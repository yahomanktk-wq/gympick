// 2026-12-23: 동작을 골라서 기록하는 머신(스테이션) — 케이블 머신 · 스미스 머신
//
// 케이블 머신 = exercise_kind 'cable' → 프리웨이트 중 도구가 케이블인 동작
// 스미스 머신 = exercise_kind 'smith' → 프리웨이트 중 smith_ok 인 동작 (바벨)
// DB에서 동작을 추가·표시하면 앱 업데이트 없이 자동으로 나온다.

import type { Machine } from '../../../data/types';
import { isCableExercise, isSmithExercise, equipmentOf, type FreeWeightExercise } from '../../../data/freeWeights';

export type StationKind = 'cable' | 'smith';

export function stationKindOf(m: Pick<Machine, 'exerciseKind'> | undefined | null): StationKind | null {
  if (m?.exerciseKind === 'cable') return 'cable';
  if (m?.exerciseKind === 'smith') return 'smith';
  return null;
}

/** 화면 문구 */
export const STATION_COPY: Record<StationKind, { title: string; placeholder: string; noun: string }> = {
  cable: { title: '케이블 동작 선택', placeholder: '케이블 동작 검색 (예: 푸시다운, 케이블컬)', noun: '케이블 동작' },
  smith: { title: '스미스 동작 선택', placeholder: '스미스 동작 검색 (예: 스쿼트, 인클라인)', noun: '스미스 동작' },
};

/** 프리웨이트 목록에서 그 머신으로 할 수 있는 동작만 Machine 모양으로 */
export function exercisesForStation(kind: StationKind, freeWeights: FreeWeightExercise[]): Machine[] {
  const pick = kind === 'cable' ? isCableExercise : isSmithExercise;
  return freeWeights
    .filter(fw => pick(fw))
    .map(fw => ({
      id: fw.id, name: fw.name, brand: fw.brand, targetMuscle: fw.targetMuscle,
      category: 'Free Weight', exerciseKind: 'freeweight' as const,
      equipment: equipmentOf(fw) as Machine['equipment'],
      smithOk: isSmithExercise(fw),
    } as Machine));
}
