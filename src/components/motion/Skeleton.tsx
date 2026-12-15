// 2026-12-15: 스켈레톤 로더 (트랜지션 #12)
//  - SkeletonBlock: 회색 자리표시. 불러오는 동안 1 → 0.5 → 1로 천천히(1000ms) 깜빡인다
//  - FadeIn: 실제 내용이 처음 나타날 때 0.97 크기 + 투명 → 제자리, 400ms
//    (원본은 블러 크로스페이드인데 앱에서는 블러 대신 크기·투명도)

import React, { useEffect, useRef } from 'react';
import { Animated, StyleProp, ViewStyle } from 'react-native';
import { C, R } from '../../theme';
import { EASE, EXIT_SCALE, useReducedMotion } from '../../theme/motion';

export function SkeletonBlock({ style }: { style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion();
  const o = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(o, { toValue: 0.5, duration: 500, easing: EASE.inOut, useNativeDriver: true }),
      Animated.timing(o, { toValue: 1,   duration: 500, easing: EASE.inOut, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [reduced]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Animated.View style={[{ backgroundColor: C.surfaceHigh, borderRadius: R.inner }, style, { opacity: o }]} />;
}

export function FadeIn({ children, style, duration = 400 }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; duration?: number }) {
  const reduced = useReducedMotion();
  const p = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(p, { toValue: 1, duration: reduced ? 0 : duration, easing: EASE.out, useNativeDriver: true }).start();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Animated.View style={[style, { opacity: p, transform: [{ scale: p.interpolate({ inputRange: [0, 1], outputRange: [EXIT_SCALE, 1] }) }] }]}>
      {children}
    </Animated.View>
  );
}
