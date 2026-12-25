// freeWeights.ts — shared free-weight exercise list
// Used by PostWorkoutLogModal (member log) and ManagerDashboard (routine builder)
// Supabase machines 테이블과 동기화된 로컬 fallback 데이터
//
// 기존 자체 제작 프리웨이트 44종(fw01~fw44)은 Gym Visual 구매 GIF 129종(fw45~fw173)으로
// 전면 교체되었다 — Supabase `machines` 테이블에서 fw01~44 행이 삭제됨(2026-08-16, 사용자
// 직접 삭제). 로컬 fallback도 DB와 어긋나지 않도록 129종만 유지한다.

import { FREE_WEIGHTS_GYMVISUAL } from './freeWeightsGymVisual';

export interface FreeWeightExercise {
  id: string;
  name: string;
  targetMuscle: string;
  brand: string;
  /** 2026-12-22: 도구 (DB machines.equipment). 로컬 fallback에는 없어서 isCableExercise가 이름으로 판별 */
  equipment?: string;
  /** 2026-12-23: 스미스 머신에서 할 수 있는 동작 (DB machines.smith_ok). 로컬 fallback에는 없어서 SMITH_FALLBACK_IDS로 판별 */
  smithOk?: boolean;
}

export const FREE_WEIGHTS: FreeWeightExercise[] = FREE_WEIGHTS_GYMVISUAL;

/** 2026-12-22: 케이블로 하는 프리웨이트 동작인지 (DB equipment 우선, 없으면 이름이 'Cable'로 시작) */
/** 2026-12-22: 프리웨이트 도구 (DB equipment 우선, 없으면 이름 앞 단어로 판별) */
export function equipmentOf(fw: { name: string; equipment?: string | null }): string {
  if (fw.equipment) return fw.equipment;
  const n = fw.name.trim().toLowerCase();
  if (n.startsWith('cable')) return 'cable';
  if (n.startsWith('barbell')) return 'barbell';
  if (n.startsWith('dumbbell')) return 'dumbbell';
  if (n.startsWith('lever')) return 'lever';
  return 'other';
}

export function isCableExercise(fw: { name: string; equipment?: string | null }): boolean {
  if (fw.equipment) return fw.equipment === 'cable';
  return /^cable\b/i.test(fw.name.trim());
}

// 2026-12-23: DB를 못 읽었을 때(로컬 fallback) 쓰는 스미스 가능 동작 — DB smith_ok와 같은 목록
const SMITH_FALLBACK_IDS = new Set([
  'fw46', 'fw47', 'fw120', 'fw65', 'fw67', 'fw69',
  'fw153', 'fw154', 'fw155', 'fw156', 'fw157', 'fw158', 'fw159', 'fw160',
  'fw161', 'fw162', 'fw163', 'fw164', 'fw165', 'fw166', 'fw167',
  'fw90', 'fw91', 'fw92', 'fw93',
]);

/** 2026-12-23: 스미스 머신으로 할 수 있는 프리웨이트 동작인지 (DB smith_ok 우선) */
export function isSmithExercise(fw: { id: string; smithOk?: boolean | null }): boolean {
  if (fw.smithOk != null) return fw.smithOk;
  return SMITH_FALLBACK_IDS.has(fw.id);
}
