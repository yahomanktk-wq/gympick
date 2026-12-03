// 2026-12-02: 운동일지 작성 '머신 선택' 화면의 목록 구성 (화면과 분리된 순수 함수)
//
// 화면은 FlatList 한 개로 그리고, 각 줄은 '섹션 제목' 또는 '카드 2장'이다.
// 카드가 많은 헬스장에서도 보이는 줄만 그려지도록(FlatList 가상화) 카드를 2개씩 묶는다.

import type { Machine } from '../../../data/types';
import type { MachineUsage } from '../../../lib/db/gymMachineUsage';
import { matchesMachineKeyword } from '../../../lib/machineFilters/koreanSearch';

export type ExerciseRow =
  | { kind: 'header'; key: string; title: string; sub?: string; toggle?: boolean }
  | { kind: 'cards';  key: string; items: Machine[] };

export function headerRow(key: string, title: string, sub?: string, toggle?: boolean): ExerciseRow {
  return { kind: 'header', key, title, sub, toggle };
}

/** 카드를 2개씩 묶어 줄로 만든다 */
export function cardRows(prefix: string, list: Machine[]): ExerciseRow[] {
  const rows: ExerciseRow[] = [];
  for (let i = 0; i < list.length; i += 2) {
    const items = list.slice(i, i + 2);
    rows.push({ kind: 'cards', key: `${prefix}-${items.map(m => m.id).join('|')}`, items });
  }
  return rows;
}

/** 머신명(표시명 포함)·브랜드·한글 별칭으로 검색 */
export function searchMachines(list: Machine[], keyword: string): Machine[] {
  const kw = keyword.trim();
  if (!kw) return list;
  return list.filter(m =>
    matchesMachineKeyword({ name: m.name, brand: m.brand, category: m.category, line: m.line }, kw) ||
    (!!m.displayName && matchesMachineKeyword({ name: m.displayName, brand: m.brand, category: m.category, line: m.line }, kw)),
  );
}

/**
 * '그 외 머신' 정렬 — 이 헬스장에서 기록한 유저 수 → 기록 횟수 순.
 * 집계가 없는 머신끼리는 원래 순서를 유지한다(Array.sort는 안정 정렬).
 */
export function sortByUsage(list: Machine[], usage: Record<string, MachineUsage>): Machine[] {
  if (Object.keys(usage).length === 0) return list;
  return [...list].sort((a, b) => {
    const ua = usage[a.id], ub = usage[b.id];
    const du = (ub?.userCount ?? 0) - (ua?.userCount ?? 0);
    if (du !== 0) return du;
    return (ub?.entryCount ?? 0) - (ua?.entryCount ?? 0);
  });
}

/**
 * 내가 이 헬스장에서 써본 머신을 최근 사용순으로 앞으로 빼고, 나머지와 나눈다.
 * triedIds는 최근 사용순으로 정렬된 머신 id 목록.
 */
export function splitTried(list: Machine[], triedIds: string[]): { tried: Machine[]; others: Machine[] } {
  if (triedIds.length === 0) return { tried: [], others: list };
  const byId = new Map(list.map(m => [m.id, m] as const));
  const tried = triedIds.map(id => byId.get(id)).filter((m): m is Machine => !!m);
  const triedSet = new Set(tried.map(m => m.id));
  return { tried, others: list.filter(m => !triedSet.has(m.id)) };
}
