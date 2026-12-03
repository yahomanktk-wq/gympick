// 2026-12-04: 오운완 레이아웃 I (F*CKING) — 아래 아치에 쓸 "[부위] DAY"의 부위 단어.
//
// 규칙
//  - 운동일지 작성 때 고른 부위 중 하나만 쓴다.
//  - 대표 4개 부위(Chest → Back → Leg → Shoulder)를 먼저 찾고, 없으면 Arms, Glutes 순.
//  - 단수형 대문자로 표기하되 SHOULDER만 SHLDR로 고정.
//  - Other / Core / Full Body 같은 부위만 있으면 null (아치 자체를 표시하지 않음).
//
// 오버레이에는 muscleLabel 문자열("Shoulder Day", "Chest + Shoulder")만 넘어오므로
// 여기서 다시 쪼개서 판단한다 — 운동일지 화면(JournalScreen)에서 다시 그릴 때도 같은 결과.

const PRIORITY: { word: string; keys: string[] }[] = [
  { word: 'CHEST', keys: ['chest', '가슴'] },
  { word: 'BACK',  keys: ['back', '등'] },
  { word: 'LEG',   keys: ['leg', 'legs', '하체', '다리'] },
  { word: 'SHLDR', keys: ['shoulder', 'shoulders', '어깨'] },
  { word: 'ARM',   keys: ['arm', 'arms', '팔'] },
  { word: 'GLUTE', keys: ['glute', 'glutes', '엉덩이', '둔근'] },
];

export function parseMuscleLabel(muscleLabel: string): string[] {
  return muscleLabel
    .replace(/[_\s]*day$/i, '')
    .split(/\s*(?:\+|,|&)\s*/)
    .map(s => s.trim().toLowerCase())
    .filter(Boolean);
}

export function fckingDayWord(muscleLabel: string): string | null {
  const picked = new Set(parseMuscleLabel(muscleLabel));
  for (const p of PRIORITY) {
    if (p.keys.some(k => picked.has(k))) return p.word;
  }
  return null;
}
