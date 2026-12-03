// 2026-12-02: 헬스장별 머신 사용 집계 (운동일지 작성 '머신 선택' 화면 정렬용)
//
// 다른 유저의 운동기록은 RLS로 직접 읽을 수 없어서, 개인 정보 없이 숫자만 돌려주는
// RPC get_gym_machine_usage(p_gym_id)를 쓴다 (supabase/migrations/20261202000000_gym_machine_usage_rpc.sql).
// 같은 헬스장을 다시 열 때마다 조회하지 않도록 5분간 메모리에 캐시한다.

import { supabase } from '../supabase';

export interface MachineUsage {
  userCount:  number;   // 이 머신을 기록한 유저 수
  entryCount: number;   // 이 머신 기록 횟수
}

const TTL_MS = 5 * 60 * 1000;
const _cache    = new Map<string, { data: Record<string, MachineUsage>; time: number }>();
const _inFlight = new Map<string, Promise<Record<string, MachineUsage>>>();

export async function fetchGymMachineUsage(gymId: string): Promise<Record<string, MachineUsage>> {
  const hit = _cache.get(gymId);
  if (hit && Date.now() - hit.time < TTL_MS) return hit.data;
  const pending = _inFlight.get(gymId);
  if (pending) return pending;

  const p = (async () => {
    try {
      const { data, error } = await supabase.rpc('get_gym_machine_usage', { p_gym_id: gymId });
      if (error || !Array.isArray(data)) return {};
      const out: Record<string, MachineUsage> = {};
      for (const row of data as { machine_id: string; user_count: number; entry_count: number }[]) {
        out[row.machine_id] = { userCount: row.user_count ?? 0, entryCount: row.entry_count ?? 0 };
      }
      _cache.set(gymId, { data: out, time: Date.now() });
      return out;
    } catch {
      return {};
    } finally {
      _inFlight.delete(gymId);
    }
  })();
  _inFlight.set(gymId, p);
  return p;
}
