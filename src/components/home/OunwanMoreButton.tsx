// 2026-12-18: 홈 오운완 그리드 아래 '운동일지 더보기 ∨' 버튼 (OunwanGrid에서 분리)
//
// 맨 아래에서 더 끌어올리면 오늘의 오운완으로 이동하는 동작의 표시 역할도 한다.
//  - iOS: 당긴 만큼 화살표가 돌아가고(∨ → ∧), 기준을 넘으면 '놓으면 오운완 보기'
//  - Android: 맨 아래에 닿으면 화살표가 아래로 두 번 통통 → 더 밀 수 있다는 힌트
//  - '동작 줄이기'가 켜져 있으면 회전·통통 없이 문구만 바뀜

import React, { useEffect, useRef } from 'react';
import { Animated, Platform, StyleSheet, Text, TouchableOpacity } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { C } from '../../theme';
import { EASE, DUR, useReducedMotion } from '../../theme/motion';
import type { OverscrollPull } from '../../hooks/useOverscrollToNavigate';

interface Props {
  onPress: () => void;
  pull?:   OverscrollPull;
}

function OunwanMoreButton({ onPress, pull }: Props) {
  const reduced = useReducedMotion();
  const bounce  = useRef(new Animated.Value(0)).current;
  const armed   = !!pull?.armed;
  const atBottom = !!pull?.atBottom;

  // Android: 맨 아래에 닿을 때마다 화살표를 두 번 통통
  useEffect(() => {
    if (Platform.OS === 'ios' || !atBottom || reduced) return;
    const hop = () => Animated.sequence([
      Animated.timing(bounce, { toValue: 1, duration: DUR.fast, easing: EASE.out,   useNativeDriver: true }),
      Animated.timing(bounce, { toValue: 0, duration: DUR.short, easing: EASE.inOut, useNativeDriver: true }),
    ]);
    const anim = Animated.sequence([hop(), hop()]);
    anim.start();
    return () => anim.stop();
  }, [atBottom, reduced, bounce]);

  const rotate = pull && !reduced
    ? pull.progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'], extrapolate: 'clamp' })
    : (armed ? '180deg' : '0deg');
  const translateY = bounce.interpolate({ inputRange: [0, 1], outputRange: [0, 4] });

  return (
    <TouchableOpacity
      style={st.more}
      activeOpacity={0.7}
      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onPress(); }}
    >
      <Text style={st.moreText}>{armed ? '놓으면 오운완 보기' : '운동일지 더보기'}</Text>
      <Animated.View style={{ transform: [{ translateY }, { rotate }] }}>
        <Ionicons name="chevron-down" size={14} color={C.accent} />
      </Animated.View>
    </TouchableOpacity>
  );
}

export default React.memo(OunwanMoreButton);

const st = StyleSheet.create({
  more: {
    flexDirection:   'row',
    alignItems:      'center',
    justifyContent:  'center',
    gap:             2,
    marginTop:       16,
    paddingVertical: 12,
  },
  moreText: { fontSize: 13, fontWeight: '700', color: C.accent },
});
