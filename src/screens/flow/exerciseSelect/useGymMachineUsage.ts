// 2026-12-02: 헬스장 머신 사용 집계 훅 — 실패하거나 불러오는 중이면 빈 객체(=기존 순서 유지)

import { useEffect, useState } from 'react';
import { fetchGymMachineUsage, type MachineUsage } from '../../../lib/db/gymMachineUsage';

export function useGymMachineUsage(gymId: string | undefined): Record<string, MachineUsage> {
  const [usage, setUsage] = useState<Record<string, MachineUsage>>({});
  useEffect(() => {
    if (!gymId) return;
    let alive = true;
    fetchGymMachineUsage(gymId).then(u => { if (alive) setUsage(u); });
    return () => { alive = false; };
  }, [gymId]);
  return usage;
}
