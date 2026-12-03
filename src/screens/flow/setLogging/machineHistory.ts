// 2026-12-02: 세트 기록 화면의 '지난 기록' — 머신별 최근 수행 기록 조립 (화면과 분리된 순수 함수)

import type { WorkoutLog, WorkoutEntry, WorkoutSet } from '../../../data/types';

export interface PastSet { weight: number; reps: number; }

export interface PastRecord {
  sessionId: string;
  date:      string;   // ISO
  gymName:   string;
  sets:      PastSet[];
  note?:     string;
}

/**
 * 한 머신의 최근 기록을 최신순으로 limit개까지 만든다.
 * 같은 날 같은 머신을 여러 번(슬롯) 기록했으면 각각 한 건으로 본다.
 */
export function buildMachineHistory(
  machineId: string,
  sessions:  WorkoutLog[],
  entries:   WorkoutEntry[],
  sets:      WorkoutSet[],
  limit = 5,
): PastRecord[] {
  const sessionById = new Map(sessions.map(s => [s.id, s] as const));
  const setsByEntry = new Map<string, WorkoutSet[]>();
  for (const st of sets) {
    const list = setsByEntry.get(st.entryId);
    if (list) list.push(st); else setsByEntry.set(st.entryId, [st]);
  }

  const records: PastRecord[] = [];
  for (const e of entries) {
    if (e.machineId !== machineId) continue;
    const session = sessionById.get(e.sessionId);
    if (!session) continue;
    const entrySets = (setsByEntry.get(e.id) ?? [])
      .slice()
      .sort((a, b) => a.setNumber - b.setNumber)
      .map(st => ({ weight: st.weight, reps: st.reps }));
    if (entrySets.length === 0 && !e.note) continue;
    records.push({
      sessionId: session.id,
      date:      session.date,
      gymName:   session.gymName,
      sets:      entrySets,
      ...(e.note ? { note: e.note } : {}),
    });
  }
  records.sort((a, b) => (b.date > a.date ? 1 : b.date < a.date ? -1 : 0));
  return records.slice(0, limit);
}

const DOW = ['일', '월', '화', '수', '목', '금', '토'];

/** "11/28 (목)" */
export function fmtPastDate(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return `${d.getMonth() + 1}/${d.getDate()} (${DOW[d.getDay()]})`;
}

/** 오늘로부터 며칠 전인지 — "오늘", "어제", "3일 전" */
export function fmtDaysAgo(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((start(new Date()) - start(d)) / 86_400_000);
  if (days <= 0) return '오늘';
  if (days === 1) return '어제';
  return `${days}일 전`;
}

export function fmtKg(w: number): string {
  return Number.isInteger(w) ? String(w) : w.toFixed(1);
}

export function fmtSet(s: PastSet): string {
  return `${fmtKg(s.weight)}kg × ${s.reps}`;
}
