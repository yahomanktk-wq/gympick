// 2026-12-22: 케이블 머신 → 케이블로 하는 프리웨이트 동작 (화면과 분리된 순수 함수)
//
// 케이블 머신 = machines.exercise_kind === 'cable'
// 케이블 동작 = 프리웨이트 중 equipment === 'cable' (DB에 추가하면 앱 업데이트 없이 자동으로 나온다)
// 2026-12-23: 스미스 머신까지 함께 다루는 함수는 stationExercises.ts. 여기엔 부위 표시 규칙이 남아 있다.

import type { Machine } from '../../../data/types';
import { isCableExercise, type FreeWeightExercise } from '../../../data/freeWeights';

export const isCableStation = (m: Pick<Machine, 'exerciseKind'> | undefined | null): boolean =>
  m?.exerciseKind === 'cable';

/** 프리웨이트 목록에서 케이블 동작만 Machine 모양으로 */
export function cableExercisesFrom(freeWeights: FreeWeightExercise[]): Machine[] {
  return freeWeights
    .filter(isCableExercise)
    .map(fw => ({
      id: fw.id, name: fw.name, brand: fw.brand, targetMuscle: fw.targetMuscle,
      category: 'Free Weight', exerciseKind: 'freeweight' as const, equipment: 'cable' as const,
    } as Machine));
}

// 부위 표시 순서와 이름 (프로젝트 고유명사 규칙: 영어 대문자)
export const CABLE_PART_ORDER = ['Chest', 'Back', 'Shoulder', 'Arms', 'Leg', 'Glutes', 'Core'] as const;
export const PART_LABEL: Record<string, string> = {
  Chest: 'CHEST', Back: 'BACK', Shoulder: 'SHOULDERS', Arms: 'ARMS',
  Leg: 'LEGS', Glutes: 'GLUTES', 'Hip (Glutes)': 'GLUTES', Core: 'CORE', Other: 'OTHER',
};

/** 운동일지에서 고른 부위가 이 동작 부위와 맞는지 (머신 선택 화면과 같은 규칙) */
export function matchesSelected(targetMuscle: string, selected: Set<string>): boolean {
  if (selected.has(targetMuscle)) return true;
  if (targetMuscle === 'Glutes' && (selected.has('Hip (Glutes)') || selected.has('Leg'))) return true;
  return false;
}
