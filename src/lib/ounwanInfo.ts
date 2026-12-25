// 2026-12-22: 오운완 인증샷 '표시할 정보' — 연속 운동 / 헬스장 이름 / 체중·키
//
// 사용자가 켠 항목만 인증샷에 작은 정보 줄로 들어간다 (예: "🔥 5일 연속 · (위치 아이콘) 아이언허브 · 178cm · 72.4kg").
// 켜고 끈 선택과 마지막 체중·키는 기기에 기억해 다음 오운완에 그대로 쓴다.
// 저장할 때는 실제로 보인 값만 workout_sessions.overlay_info에 남겨 '오버레이만 저장'에서 똑같이 다시 그린다.

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { UserSplitConfig, WorkoutLog } from '../data/types';
import { buildWorkoutDayMap } from './streak/workoutDays';
import { computeStreakWithSplit } from './streak/computeStreak';
import { dayKey } from './streak/dayKey';
import { knownFields, type OverlayField } from './overlayFields';

export interface OunwanInfoPrefs {
  streak: boolean;
  gym:    boolean;
  body:   boolean;
  /** 레이아웃에 원래 있는 데이터 중 끈 항목 (2026-12-25) */
  hidden: OverlayField[];
}

/** 인증샷에 실제로 보인 값 (꺼진 항목은 없음) */
export interface OunwanInfo {
  streak?:   number;
  gymName?:  string;
  weightKg?: number;
  heightCm?: number;
  /** 레이아웃에서 끈 항목 — '오버레이만 저장'에서 똑같이 다시 그리려고 함께 저장 */
  hidden?:   string[];
}

export const DEFAULT_PREFS: OunwanInfoPrefs = { streak: false, gym: false, body: false, hidden: [] };

const KEY = (uid: string) => `ounwan_info_v1:${uid}`;

interface Stored { prefs: OunwanInfoPrefs; weightKg?: number; heightCm?: number }

export async function loadOunwanInfoStore(uid: string): Promise<Stored> {
  try {
    const raw = await AsyncStorage.getItem(KEY(uid));
    if (!raw) return { prefs: DEFAULT_PREFS };
    const v = JSON.parse(raw);
    return { prefs: { ...DEFAULT_PREFS, ...(v.prefs ?? {}), hidden: knownFields(v.prefs?.hidden) }, weightKg: v.weightKg, heightCm: v.heightCm };
  } catch {
    return { prefs: DEFAULT_PREFS };
  }
}

export function saveOunwanInfoStore(uid: string, s: Stored): void {
  AsyncStorage.setItem(KEY(uid), JSON.stringify(s)).catch(() => {});
}

/** 지난 운동일지에서 가장 최근에 저장한 키·체중 (기기에 기억된 값이 없을 때 사용) */
export function lastBodyFromSessions(sessions: WorkoutLog[]): { weightKg?: number; heightCm?: number } {
  const sorted = [...sessions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  return {
    weightKg: sorted.find(s => s.bodyWeight)?.bodyWeight,
    heightCm: sorted.find(s => s.heightCm)?.heightCm,
  };
}

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/** 정보 줄의 한 조각. icon이 있으면 글자 앞에 아이콘을 그린다 */
export interface OunwanInfoPart {
  text:  string;
  icon?: 'location';
}

/** 정보 줄 내용. 보일 게 없으면 [] */
export function buildInfoParts(info: OunwanInfo | null | undefined): OunwanInfoPart[] {
  if (!info) return [];
  const parts: OunwanInfoPart[] = [];
  if (info.streak && info.streak >= 2) parts.push({ text: `🔥 ${info.streak}일 연속` });
  if (info.gymName) parts.push({ text: info.gymName, icon: 'location' });
  if (info.heightCm) parts.push({ text: `${fmt(info.heightCm)}cm` });
  if (info.weightKg) parts.push({ text: `${fmt(info.weightKg)}kg` });
  return parts;
}

/** 오늘 운동을 포함한 연속 운동 일수 (홈 연속 기록과 같은 규칙) */
export function computeOunwanStreak(sessions: WorkoutLog[], split: UserSplitConfig | null): number {
  const days = buildWorkoutDayMap(sessions);
  const today = dayKey(new Date());
  if (!days.has(today)) days.set(today, ['운동']);
  return computeStreakWithSplit(days, split);
}

/** 입력 글자 → 숫자 (범위 밖이면 undefined) */
export function parseBody(text: string, min: number, max: number): number | undefined {
  const n = parseFloat(text.replace(',', '.'));
  if (!isFinite(n) || n < min || n > max) return undefined;
  return Math.round(n * 10) / 10;
}
