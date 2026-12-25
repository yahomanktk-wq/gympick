// 2026-12-25: 오운완 인증샷 레이아웃에 원래 있던 데이터(수행루틴·타겟부위·운동일시·닉네임) 켜고 끄기
// 수행루틴 = 머신 목록 + 브랜드 + 무게×횟수를 한 번에 (따로 끄는 항목은 삭제)
//
// 끈 항목은 레이아웃에 넘기는 값을 비워서 숨긴다 (applyOverlayFields).
// 레이아웃들은 값이 비어 있으면 그 자리를 그리지 않는다.
// 미리보기 · 카메라 미리보기 · 운동일지 '오버레이만 저장'이 모두 이 함수를 거쳐 같은 결과가 나온다.

import type { LayoutType } from '../screens/flow/PostWorkoutLogModal';

export type OverlayField = 'machines' | 'muscle' | 'datetime' | 'nickname';

const ALL_FIELDS: readonly string[] = ['machines', 'muscle', 'datetime', 'nickname'] satisfies OverlayField[];

/** 기기에 저장된 값 중 지금도 있는 항목만 (없어진 'brand'·'sets'가 꺼진 채 남지 않게) */
export function knownFields(hidden: unknown): OverlayField[] {
  return Array.isArray(hidden) ? hidden.filter((f): f is OverlayField => ALL_FIELDS.includes(f)) : [];
}

/** 레이아웃 디자인에 원래 없는 항목 */
const NOT_IN_LAYOUT: Partial<Record<LayoutType, OverlayField[]>> = {
  f: ['nickname', 'datetime'],   // Poster
  g: ['nickname'],               // Roster
};

export function isFieldInLayout(field: OverlayField, layout: LayoutType): boolean {
  return !(NOT_IN_LAYOUT[layout]?.includes(field));
}

interface OverlayData {
  exercises:   { id: string; name: string; brand: string; targetMuscle: string }[];
  logs:        Record<string, { weight: number; reps: number }[]>;
  nickname:    string;
  timestamp:   string;
  muscleLabel: string;
}

/** 끈 항목을 비운 레이아웃 데이터 */
export function applyOverlayFields<T extends OverlayData>(data: T, hidden: readonly string[] | undefined, layout: LayoutType): T {
  if (!hidden || hidden.length === 0) return data;
  const off = (f: OverlayField) => hidden.includes(f) && isFieldInLayout(f, layout);
  return {
    ...data,
    nickname:    off('nickname') ? '' : data.nickname,
    timestamp:   off('datetime') ? '' : data.timestamp,
    muscleLabel: off('muscle') ? '' : data.muscleLabel,
    exercises:   off('machines') ? [] : data.exercises,
  };
}

/** '[BRAND] ' — 브랜드가 비어 있으면 '' */
export function brandTag(brand: string): string {
  return brand ? `[${brand.toUpperCase()}] ` : '';
}
