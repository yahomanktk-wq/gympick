// 2026-11-29: 홈 화면 '오늘의 명언' — 주간 썸네일과 오늘의 오운완 사이
// 박스·배경 없이 가운데 정렬 문장 + '- 말한 사람 -' (작자 미상이면 생략)
// 날짜로 정한 문장부터 시작해 10초마다 다음 문장으로, 탭하면 바로 다음 문장으로 바뀐다.
// 홈 화면을 보고 있을 때만 자동으로 넘긴다.

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { C } from '../../theme';
import { screenPad } from '../../theme/responsive';
import { kstToday } from '../../lib/kstDate';
import {
  getCachedQuotes, refreshQuotes, rotation, speakerLabel, type DailyQuote as Quote,
} from '../../lib/quotes/dailyQuote';

const AUTO_NEXT_MS = 10_000;

/** '...다. ...다!' → 문장 단위 배열 (마침표·느낌표·물음표 뒤 공백에서 나눔) */
function splitSentences(body: string): string[] {
  return body.replace(/([.!?])\s+/g, '$1\n').split('\n').map(s => s.trim()).filter(Boolean);
}
const FADE_MS = 180;

export default function DailyQuote() {
  const [order, setOrder] = useState<Quote[]>([]);
  const [idx, setIdx] = useState(0);
  const opacity = useRef(new Animated.Value(1)).current;
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    let alive = true;
    const apply = (list: Quote[], keepIdx: boolean) => {
      if (!alive || list.length === 0) return;
      const r = rotation(list, kstToday());
      setOrder(r.order);
      if (!keepIdx) setIdx(r.start);
    };
    getCachedQuotes().then(list => apply(list, false));
    // 저장된 목록이 이미 보이고 있으면 위치는 그대로 두고 목록만 바꾼다
    refreshQuotes().then(list => apply(list, true)).catch(() => {});
    return () => { alive = false; };
  }, []);

  // 목록을 처음 받았는데 아직 위치를 못 정했으면 날짜 위치로
  useEffect(() => {
    if (order.length > 0 && idx >= order.length) setIdx(rotation(order).start % order.length);
  }, [order, idx]);

  const next = useCallback(() => {
    if (order.length < 2) return;
    Animated.timing(opacity, { toValue: 0, duration: FADE_MS, useNativeDriver: true }).start(() => {
      setIdx(i => (i + 1) % order.length);
      Animated.timing(opacity, { toValue: 1, duration: FADE_MS, useNativeDriver: true }).start();
    });
  }, [order.length, opacity]);

  const startTimer = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    timer.current = setInterval(next, AUTO_NEXT_MS);
  }, [next]);

  useFocusEffect(
    useCallback(() => {
      startTimer();
      return () => { if (timer.current) clearInterval(timer.current); timer.current = null; };
    }, [startTimer])
  );

  const quote = order[idx];
  if (!quote) return null;
  const speaker = speakerLabel(quote);

  return (
    <Pressable
      style={st.wrap}
      onPress={() => { next(); startTimer(); }}
      accessibilityRole="button"
      accessibilityLabel={`오늘의 명언. ${quote.body}${speaker ? ` ${speaker}` : ''}. 탭하면 다른 명언`}
    >
      <Animated.View style={[st.inner, { opacity }]}>
        {/* 2026-11-29: 단어 중간에서 줄이 끊기지 않도록 단어 단위로 배치
            2026-11-30: 문장마다 새 줄로 시작 — 한 단어만 다음 줄로 넘어가는 어색한 줄바꿈 방지 */}
        {splitSentences(quote.body).map((sentence, si) => (
          <View key={si} style={st.bodyRow}>
            {sentence.split(/\s+/).filter(Boolean).map((w, i) => (
              <Text key={i} style={st.body}>{w}</Text>
            ))}
          </View>
        ))}
        {speaker && <Text style={st.speaker} numberOfLines={1}>- {speaker} -</Text>}
      </Animated.View>
    </Pressable>
  );
}

const st = StyleSheet.create({
  wrap: {
    marginHorizontal: screenPad,
    paddingHorizontal: 8,
    paddingBottom:    24,
  },
  inner: { alignItems: 'center' },
  bodyRow: {
    flexDirection:  'row',
    flexWrap:       'wrap',
    justifyContent: 'center',
    columnGap:      4,
  },
  body: {
    fontSize:      15,
    lineHeight:    22,
    fontWeight:    '600',
    color:         C.text,
    textAlign:     'center',
    letterSpacing: -0.2,
  },
  speaker: {
    marginTop:  6,
    fontSize:   12,
    fontWeight: '500',
    color:      C.textDim,
  },
});
