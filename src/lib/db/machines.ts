import { supabase } from '../supabase';
import { Machine, MachineWithGyms, ExerciseKind } from '../../data/types';
import { uploadMachineImage } from '../machineImageUpload';
import { readPersistedCache, writePersistedCache, clearPersistedCache } from './persistentCache';
// data/machines.ts(약 330KB, 1,984개 머신 정적 데이터)는 Supabase 조회가
// 실패했을 때만 쓰이는 폴백이라, 앱 시작 시 항상 파싱되는 top-level import
// 대신 실제로 필요한 에러 경로에서만 동적 import로 불러온다.

// ── 메모리 캐시 ──────────────────────────────────────────────
let _machinesCache:     MachineWithGyms[] | null = null;
let _machinesCacheTime: number                   = 0;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5분

// ── 기기 저장 캐시 (2026-10-31) ──────────────────────────────
// 앱을 새로 켜서 메모리 캐시가 비어 있을 때, 지난번에 받아 둔 목록을 기기
// 파일에서 먼저 꺼내 바로 보여주고 최신 목록은 뒤에서 받아 갱신한다.
const PERSIST_KEY = 'machines';
// invalidate 직후에는 기기 캐시(옛 데이터)를 건너뛰고 반드시 서버에서 받는다
let _skipPersisted = false;
// 같은 시점에 여러 화면이 호출해도 서버 요청은 한 번만
let _machinesInFlight: Promise<MachineWithGyms[] | null> | null = null;
// invalidate 전에 시작된 요청이 늦게 끝나 옛 데이터로 캐시를 덮어쓰지 않도록 세대를 센다
let _machinesGeneration = 0;

export function invalidateMachinesCache() {
  _machinesCache     = null;
  _machinesCacheTime = 0;
  _skipPersisted     = true;
  _machinesGeneration += 1;
  _machinesInFlight  = null;
  clearPersistedCache(PERSIST_KEY);
}

export function getMachinesCacheSync(): MachineWithGyms[] {
  return _machinesCache ?? [];
}

// --- Row type matching the Supabase `machines` table schema

type MachineRow = {
  id:            string;
  name:          string;
  display_name:  string | null;
  brand:         string;
  target_muscle: string;
  category:      string;
  exercise_kind: string;
  image_url:     string | null;
  blurhash:      string | null;
  line:          string | null;
  equipment?:    string | null;   // 2026-12-22
  smith_ok?:     boolean | null;  // 2026-12-23
};

// 모든 조회 함수가 공유하는 select 컬럼 목록 — 어드민 수정 화면이 기존 값을
// 그대로 불러와 편집하려면 display_name까지 항상 함께 조회돼야 한다.
const MACHINE_SELECT_COLUMNS = 'id, name, display_name, brand, target_muscle, category, exercise_kind, image_url, blurhash, line, equipment, smith_ok';

// PostgREST(Supabase)는 한 번의 조회당 반환 행 수에 상한이 있어서, 테이블이
// 이 상한을 넘기면 뒤쪽 행이 응답에서 조용히 잘려나간다(에러 없이 누락됨).
// 테이블이 계속 커지는 걸 고려해 하드코딩된 상한 대신 끝까지 페이지를 돌며
// 전부 가져온다.
const FETCH_PAGE_SIZE = 1000;

// 2026-10-03: 순차(while) 페이지네이션 → "1페이지째에 count까지 같이 받고,
// 나머지 페이지는 병렬로 동시 요청"하는 방식으로 변경.
// 이전 방식은 테이블이 커질수록(1000행 페이지 기준 4페이지 이상) 왕복이
// 그만큼 순차로 누적돼서, 캐시가 비어있는 콜드 상태(앱 첫 기동 등)에서
// 체감 지연의 원인이 됐다. count를 별도 요청 없이 1페이지 응답에 얹어
// 받아오면(Supabase의 `{ count: 'exact' }` 옵션) 왕복 횟수를 테이블 크기와
// 무관하게 "1번 + 나머지 전부 동시 1번" 수준으로 유지할 수 있다.
async function fetchAllRows<T>(
  queryPage: (
    from: number,
    to: number,
    withCount: boolean,
  ) => PromiseLike<{ data: T[] | null; count: number | null; error: any }>,
): Promise<{ data: T[] | null; error: any }> {
  const first = await queryPage(0, FETCH_PAGE_SIZE - 1, true);
  if (first.error) return { data: null, error: first.error };

  const firstPage = first.data ?? [];
  const total     = first.count ?? firstPage.length;

  if (total <= FETCH_PAGE_SIZE) {
    return { data: firstPage, error: null };
  }

  const remainingPageCount = Math.ceil(total / FETCH_PAGE_SIZE) - 1;
  const remainingPromises  = Array.from({ length: remainingPageCount }, (_, i) => {
    const from = (i + 1) * FETCH_PAGE_SIZE;
    const to   = from + FETCH_PAGE_SIZE - 1;
    return queryPage(from, to, false);
  });

  const remainingResults = await Promise.all(remainingPromises);
  const allRows: T[] = [...firstPage];
  for (const { data, error } of remainingResults) {
    if (error) return { data: null, error };
    allRows.push(...(data ?? []));
  }

  return { data: allRows, error: null };
}

function rowToMachine(row: MachineRow): Machine {
  return {
    id:           row.id,
    name:         row.name,
    displayName:  row.display_name ?? undefined,
    brand:        row.brand,
    targetMuscle: row.target_muscle,
    category:     row.category,
    exerciseKind: row.exercise_kind as ExerciseKind,
    imageUrl:     row.image_url ?? undefined,
    blurhash:     row.blurhash ?? undefined,
    line:         row.line ?? undefined,
    equipment:    (row.equipment ?? undefined) as Machine['equipment'],
    smithOk:      row.smith_ok ?? undefined,
    // machines 테이블엔 별도 is_custom 컬럼이 없어서 brand로 판별한다 — 노브랜드
    // 카탈로그는 항상 brand='NONE'으로 시딩되는 규칙(src/data/customMachines.ts).
    isCustom:     row.brand === 'NONE',
  };
}

// --- Query functions

/** Fetch all machines. Falls back to mock data on error. */
export async function fetchMachines(): Promise<MachineWithGyms[]> {
  // 캐시 유효하면 즉시 반환
  const now = Date.now();
  if (_machinesCache && now - _machinesCacheTime < CACHE_TTL_MS) {
    return _machinesCache;
  }

  // 앱 첫 호출(메모리 비어 있음): 기기에 저장된 목록이 있으면 먼저 돌려주고,
  // 서버 최신 목록은 뒤에서 받아 메모리·기기 캐시를 갱신한다.
  if (!_machinesCache && !_skipPersisted) {
    const persisted = await readPersistedCache<MachineWithGyms[]>(PERSIST_KEY);
    if (persisted?.data?.length && !_machinesCache && !_skipPersisted) {
      _machinesCache     = persisted.data;
      _machinesCacheTime = Date.now();
      loadMachinesFromNetwork(); // 기다리지 않음
      return persisted.data;
    }
  }

  const fresh = await loadMachinesFromNetwork();
  if (fresh) return fresh;

  // 서버 실패 → 메모리 → 기기 캐시 → 번들 데이터 순으로 대체
  if (_machinesCache) return _machinesCache;
  const persisted = await readPersistedCache<MachineWithGyms[]>(PERSIST_KEY);
  if (persisted?.data?.length) return persisted.data;
  const { MACHINES } = await import('../../data/machines');
  return MACHINES;
}

/** 서버에서 머신 목록을 받아 메모리·기기 캐시를 갱신한다. 실패하면 null. 동시 호출은 하나로 합친다. */
function loadMachinesFromNetwork(): Promise<MachineWithGyms[] | null> {
  if (_machinesInFlight) return _machinesInFlight;
  const gen = _machinesGeneration;
  const p: Promise<MachineWithGyms[] | null> = fetchMachinesFromServer(gen)
    .catch(e => {
      if (__DEV__) console.warn('[db/machines] 서버 조회 예외:', e);
      return null;
    })
    .finally(() => { if (_machinesInFlight === p) _machinesInFlight = null; });
  _machinesInFlight = p;
  return p;
}

async function fetchMachinesFromServer(gen: number): Promise<MachineWithGyms[] | null> {
  // 머신 목록과 gym_machines를 동시에 한 번에 가져옴 (N+1 쿼리 방지)
  // 두 테이블 모두 한 번의 조회 상한(PostgREST 기본/설정값)을 넘길 수 있는
  // 규모라 fetchAllRows로 페이지를 끝까지 돌며 전부 가져온다(1페이지 응답에
  // 실린 count로 필요한 나머지 페이지를 병렬 요청).
  const [machinesResult, gymMachinesResult] = await Promise.all([
    fetchAllRows<MachineRow>((from, to, withCount) =>
      supabase
        .from('machines')
        .select(MACHINE_SELECT_COLUMNS, withCount ? { count: 'exact' } : undefined)
        .order('name')
        .range(from, to),
    ),
    fetchAllRows<{ machine_id: string; gym_id: string }>((from, to, withCount) =>
      supabase
        .from('gym_machines')
        .select('machine_id, gym_id', withCount ? { count: 'exact' } : undefined)
        .range(from, to),
    ),
  ]);

  if (machinesResult.error || !machinesResult.data?.length) {
    if (__DEV__ && machinesResult.error) console.warn('[db/machines] fetchMachines error, using fallback:', machinesResult.error.message);
    return null;
  }
  // gym_machines만 실패하면 보유 헬스장 정보가 전부 비어 보이므로, 이 경우도
  // 실패로 보고 기존 캐시를 유지한다(빈 gymIds로 캐시를 덮어쓰지 않도록)
  if (gymMachinesResult.error) {
    if (__DEV__) console.warn('[db/machines] gym_machines error, keeping cache:', gymMachinesResult.error.message);
    return null;
  }

  // gym_machines를 machineId 기준으로 인메모리 맵핑
  const gymMap = new Map<string, string[]>();
  for (const row of (gymMachinesResult.data ?? [])) {
    const existing = gymMap.get(row.machine_id) ?? [];
    existing.push(row.gym_id);
    gymMap.set(row.machine_id, existing);
  }

  // 노브랜드(NONE) 카탈로그도 다른 머신과 동일하게 Supabase machines
  // 테이블이 유일한 원본이다 — 43개 로우가 실제로 DB에 있어야 여기 노출된다
  // (src/data/customMachines.ts 내용과 동일하게 시딩되어 있어야 함, seed SQL
  // 참고). Supabase 조회가 실패했을 때만 아래 catch 없는 에러 경로에서
  // 로컬 MACHINES(=BASE_MACHINES + CUSTOM_MACHINES)로 폴백한다.
  const result = machinesResult.data.map(row => ({
    ...rowToMachine(row),
    gymIds: gymMap.get(row.id) ?? [],
  }));

  // 요청 도중 invalidate됐다면 이 결과는 옛 데이터일 수 있어 캐시에 넣지 않는다
  if (gen !== _machinesGeneration) return result;

  _machinesCache     = result;
  _machinesCacheTime = Date.now();
  _skipPersisted     = false;
  writePersistedCache(PERSIST_KEY, result); // 기다리지 않음
  return result;
}

/** Free Weight 머신만 조회. Falls back to local FREE_WEIGHTS on error. */
export async function fetchFreeWeights(): Promise<MachineWithGyms[]> {
  const { data, error } = await supabase
    .from('machines')
    .select(MACHINE_SELECT_COLUMNS)
    .eq('exercise_kind', 'freeweight')
    .order('target_muscle');

  if (error || !data?.length) {
    if (__DEV__ && error) console.warn('[db/machines] fetchFreeWeights error, using local:', error.message);
    const { FREE_WEIGHTS } = await import('../../data/freeWeights');
    return FREE_WEIGHTS.map(fw => ({
      id:           fw.id,
      name:         fw.name,
      brand:        fw.brand,
      targetMuscle: fw.targetMuscle,
      category:     'Free Weight',
      exerciseKind: 'freeweight' as const,
      gymIds:       [],
    }));
  }

  return data.map(row => ({
    ...rowToMachine(row),
    gymIds: [],
  }));
}

/** Fetch a single machine by id. Falls back to mock data on error. */
export async function fetchMachine(id: string): Promise<MachineWithGyms | undefined> {
  const { data, error } = await supabase
    .from('machines')
    .select(MACHINE_SELECT_COLUMNS)
    .eq('id', id)
    .single();

  if (error || !data) {
    if (__DEV__ && error) console.warn('[db/machines] fetchMachine error, using mock:', error.message);
    const { MACHINES } = await import('../../data/machines');
    return MACHINES.find(m => m.id === id);
  }

  const { getMachineGymIds } = await import('./gymMachines');
  return { ...rowToMachine(data), gymIds: await getMachineGymIds(id) };
}

// --- Admin: 신규 브랜드 머신 직접 등록 (승인 절차 없음, 즉시 반영)

/** 영문/숫자만 남기고 소문자로 변환 — id 조합용. */
function slugifyIdPart(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

/**
 * 브랜드+타겟부위 조합으로 다음 사용 가능한 순번을 붙인 새 머신 id를 생성한다.
 * 형식: `<브랜드slug>_<타겟부위slug>_<2자리 순번>` (예: `lifefitness_chest_01`).
 * 같은 접두사를 가진 기존 id들을 조회해 가장 큰 순번의 다음 값을 사용한다 —
 * 동시 등록으로 인한 충돌은 insertMachine()의 재시도 루프에서 한 번 더 방어한다.
 */
export async function generateMachineId(brand: string, targetMuscle: string): Promise<string> {
  const prefix     = `${slugifyIdPart(brand)}_${slugifyIdPart(targetMuscle)}`;
  const likePrefix = prefix.replace(/_/g, '\\_'); // ILIKE에서 '_'는 와일드카드라 이스케이프 필요

  const { data, error } = await supabase
    .from('machines')
    .select('id')
    .ilike('id', `${likePrefix}\\_%`);

  if (error && __DEV__) {
    console.warn('[db/machines] generateMachineId query failed:', error.message);
  }

  const seqPattern = new RegExp(`^${prefix}_(\\d+)$`);
  let maxSeq = 0;
  for (const row of data ?? []) {
    const match = row.id.match(seqPattern);
    if (match) maxSeq = Math.max(maxSeq, parseInt(match[1], 10));
  }

  const next   = maxSeq + 1;
  const padded = next < 100 ? String(next).padStart(2, '0') : String(next);
  return `${prefix}_${padded}`;
}

export interface NewMachineInput {
  name:         string;
  /** 화면에 name 대신 우선 표시할 이름(선택). */
  displayName?: string;
  brand:        string;
  targetMuscle: string;
  category:     string;
  /** 제품 라인명(선택). 값이 있을 때만 MachineCard에 뱃지로 표시된다. */
  line?:         string;
  /** 'machine' | 'freeweight' | 'cable' | 'smith'. 생략하면 'machine'. */
  exerciseKind?: ExerciseKind;
  /** 2026-12-22: 프리웨이트일 때 도구 (cable/barbell/dumbbell/lever/other) */
  equipment?:    string;
  /** 2026-12-23: 스미스 머신에서 할 수 있는 동작 (프리웨이트만) */
  smithOk?:      boolean;
  /**
   * 이미 800×800 흰 배경 정사각형으로 합성된 로컬 이미지 경로(선택).
   * 전달하면 생성된 id로 webp 변환·업로드까지 이 함수 안에서 처리한다
   * (파일명이 최종 id에 종속되므로 id 생성과 업로드를 한 곳에서 묶어 처리).
   */
  squareImageLocalUri?: string;
}

/**
 * 어드민이 신규 브랜드 머신을 카탈로그에 직접 등록한다 — 매니저 신청 큐와
 * 달리 승인 절차 없이 즉시 반영된다. id는 자동 생성되며, 동시 등록으로
 * id가 충돌(23505 unique_violation)하면 다음 순번으로 최대 3회까지
 * 재시도한다. 쓰기 함수라 실패 시 폴백 없이 에러를 그대로 반환한다.
 */
export async function insertMachine(
  input: NewMachineInput,
): Promise<{ id: string } | { error: string }> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const id = await generateMachineId(input.brand, input.targetMuscle);

    let imageUrl: string | undefined;
    let blurhash: string | undefined;
    if (input.squareImageLocalUri) {
      // upsert:true — 이전 시도에서 이미지 업로드까진 성공했지만(그 다음 단계인
      // machines insert가 실패해) id가 재사용되는 재시도 케이스에서, 파일이
      // 이미 있다는 이유로 재업로드가 조용히 실패해 image_url이 null로 저장되는
      // 걸 막는다.
      const uploaded = await uploadMachineImage(input.squareImageLocalUri, id, { upsert: true });
      imageUrl = uploaded.url ?? undefined;
      blurhash = uploaded.blurhash;
    }

    const { error } = await supabase.from('machines').insert({
      id,
      name:          input.name,
      display_name:  input.displayName?.trim() || null,
      brand:         input.brand,
      target_muscle: input.targetMuscle,
      category:      input.category,
      line:          input.line?.trim() || null,
      exercise_kind: input.exerciseKind ?? 'machine',
      equipment:     (input.exerciseKind === 'freeweight' ? input.equipment : null) ?? null,
      smith_ok:      input.exerciseKind === 'freeweight' ? !!input.smithOk : false,
      image_url:     imageUrl ?? null,
      // blurhash를 여기서 같이 채우면 DB 트리거(AFTER INSERT WHEN blurhash is
      // null)가 이 행에는 발동하지 않는다 — SQL 벌크 insert 등 이 함수를 거치지
      // 않는 경로만 트리거가 커버하게 되어 중복 계산 없이 자연스럽게 역할이 나뉜다.
      blurhash:      blurhash ?? null,
    });

    if (!error) {
      invalidateMachinesCache();
      return { id };
    }

    if (error.code !== '23505') {
      return { error: error.message };
    }
    // 23505(id 충돌) — 루프를 돌며 다음 순번으로 재시도
  }

  return { error: '머신 ID 생성에 반복적으로 실패했습니다. 다시 시도해주세요.' };
}

export interface MachineUpdateInput {
  id:            string;
  name:          string;
  displayName?:  string;
  category:      string;
  line?:         string;
  exerciseKind:  ExerciseKind;
  /** 2026-12-22: 프리웨이트일 때 도구 */
  equipment?:    string;
  /** 2026-12-23: 스미스 머신에서 할 수 있는 동작 (프리웨이트만) */
  smithOk?:      boolean;
  /**
   * 새 이미지로 교체할 때만 전달한다(선택). 이미 800×800 흰 배경 정사각형으로
   * 합성된 로컬 이미지 경로 — 전달하지 않으면 기존 image_url을 그대로 둔다.
   * 파일명은 id로 고정되므로 업로드 시 upsert로 기존 파일을 덮어쓴다.
   */
  squareImageLocalUri?: string;
}

/**
 * 기존 머신 정보를 수정한다. id·brand·target_muscle은 여기서 바꾸지 않는다 —
 * id는 gym_machines/favorite_machines 등에서 참조되는 키라 브랜드나
 * 타겟부위가 바뀌어도 자동으로 재생성하지 않기로 했다(어드민 화면에서도
 * 두 필드는 잠긴 채로 표시만 된다). 실패 시 폴백 없이 에러를 그대로 반환한다.
 */
export async function updateMachine(
  input: MachineUpdateInput,
): Promise<{ ok: true } | { error: string }> {
  const patch: Record<string, unknown> = {
    name:          input.name,
    display_name:  input.displayName?.trim() || null,
    category:      input.category,
    line:          input.line?.trim() || null,
    exercise_kind: input.exerciseKind,
    equipment:     input.exerciseKind === 'freeweight' ? (input.equipment ?? null) : null,
    smith_ok:      input.exerciseKind === 'freeweight' ? !!input.smithOk : false,
  };

  if (input.squareImageLocalUri) {
    const uploaded = await uploadMachineImage(input.squareImageLocalUri, input.id, { upsert: true });
    if (!uploaded.url) {
      return { error: '이미지 업로드에 실패했습니다. 다른 값은 저장되지 않았어요 — 다시 시도해주세요.' };
    }
    patch.image_url = uploaded.url;
    // 이미지를 교체하면 이전 blurhash는 새 이미지와 맞지 않게 되므로 함께 갱신한다.
    // (참고: 기존 DB 트리거는 INSERT에만 반응해 UPDATE로 이미지를 바꾸는 경로는
    // 커버하지 못했음 — 클라이언트에서 직접 채워 이 틈도 같이 메운다)
    patch.blurhash = uploaded.blurhash ?? null;
  }

  const { error } = await supabase.from('machines').update(patch).eq('id', input.id);

  if (error) {
    return { error: error.message };
  }

  invalidateMachinesCache();
  return { ok: true };
}
