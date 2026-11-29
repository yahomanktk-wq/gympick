// 2026-11-29: 홈 화면 '오늘의 명언'
// - Supabase daily_quotes 표에서 읽는다 (쓰기는 어드민만).
// - 시작 문장은 날짜(KST)로 정하고, 10초마다 또는 탭하면 다음 문장으로 넘어간다.
// - 목록을 고정 시드로 섞은 뒤 날짜 순서대로 돌려서, 목록 길이만큼은 겹치지 않는다.
// - 마지막으로 받은 목록을 기기에 저장해 두고 먼저 보여준다 (홈 진입 시 깜빡임 방지).

import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../supabase';
import { kstToday } from '../kstDate';

export interface DailyQuote {
  id:      number;
  body:    string;
  speaker: string;
  source:  string | null;
}

const CACHE_KEY = 'daily-quotes-v1';
const SHUFFLE_SEED = 20261129;

let memory: DailyQuote[] | null = null;

/** 작은 고정 시드 난수 (mulberry32) */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(list: DailyQuote[]): DailyQuote[] {
  const out = [...list];
  const rnd = seeded(SHUFFLE_SEED);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** KST 날짜 → 1970-01-01부터 지난 일수 */
function dayNumber(ymd: string): number {
  const [y, m, d] = ymd.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}

/** 섞인 순서의 목록과, 오늘 시작할 위치 */
export function rotation(list: DailyQuote[], ymd: string = kstToday()): { order: DailyQuote[]; start: number } {
  const order = shuffled(list);
  return { order, start: order.length > 0 ? dayNumber(ymd) % order.length : 0 };
}

/** 기기에 저장된 목록 (없으면 빈 배열) */
export async function getCachedQuotes(): Promise<DailyQuote[]> {
  if (memory) return memory;
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    if (raw) memory = JSON.parse(raw) as DailyQuote[];
  } catch {}
  return memory ?? [];
}

/** Supabase에서 최신 목록을 받아 저장 (실패하면 저장된 목록 유지) */
export async function refreshQuotes(): Promise<DailyQuote[]> {
  const { data, error } = await supabase
    .from('daily_quotes')
    .select('id, body, speaker, source')
    .eq('active', true)
    .order('sort', { ascending: true });
  if (error || !data) return getCachedQuotes();
  memory = data as DailyQuote[];
  AsyncStorage.setItem(CACHE_KEY, JSON.stringify(memory)).catch(() => {});
  return memory;
}

/** 표시용 말한 사람: '렌고쿠 쿄쥬로 (귀멸의 칼날)'. 작자 미상이면 null (표시 안 함) */
export function speakerLabel(q: DailyQuote): string | null {
  if (!q.speaker || q.speaker === '작자 미상') return null;
  return q.source ? `${q.speaker} (${q.source})` : q.speaker;
}
