// 2026-11-30: 인증샷 제목·저장 부위는 "선택한 부위 중 실제로 운동한 부위"만 쓴다.
// 예) Leg, Arms를 선택했지만 하체·엉덩이 머신만 했다면 → ['Leg']
//
// 규칙
// - 머신 부위가 'Chest, Shoulder'처럼 여러 개면, 그중 선택한 부위와 겹치는 것만 인정한다.
// - Leg를 선택하고 Glutes는 선택하지 않았다면, 엉덩이 머신도 Leg로 인정한다
//   (머신 선택 화면에서도 Leg 선택 시 엉덩이 머신을 함께 보여준다).
// - 선택한 부위 중 하나도 해당하지 않으면(예외 상황) 선택한 부위를 그대로 돌려준다.
// - 선택한 순서는 유지한다.

export interface MuscleExercise {
  targetMuscle: string;
}

function musclesOf(target: string): string[] {
  return target.split(',').map(s => s.trim()).filter(Boolean);
}

export function performedMuscles(selected: string[], exercises: MuscleExercise[]): string[] {
  if (selected.length === 0) return selected;
  const selectedSet = new Set(selected);
  const done = new Set<string>();

  for (const ex of exercises) {
    for (const m of musclesOf(ex.targetMuscle ?? '')) {
      if (selectedSet.has(m)) {
        done.add(m);
      } else if (m === 'Glutes' && selectedSet.has('Leg')) {
        done.add('Leg');
      }
    }
  }

  const result = selected.filter(m => done.has(m));
  return result.length > 0 ? result : selected;
}
