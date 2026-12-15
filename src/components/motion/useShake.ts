// 2026-12-15: 에러 쉐이크 (트랜지션 #10)
//  잘못된 입력을 좌우로 흔든다: 0 → +6 → −6 → +4 → 0px, 총 280ms
//  const { shakeStyle, shake } = useShake();
//  <Animated.View style={shakeStyle}>…</Animated.View>,  에러 때 shake()

import { useRef } from 'react';
import { Animated } from 'react-native';
import * as Haptics from 'expo-haptics';
import { EASE, useReducedMotion } from '../../theme/motion';

export function useShake() {
  const reduced = useReducedMotion();
  const x = useRef(new Animated.Value(0)).current;

  function shake() {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    if (reduced) return;
    x.setValue(0);
    const step = (to: number) => Animated.timing(x, { toValue: to, duration: 70, easing: EASE.out, useNativeDriver: true });
    Animated.sequence([step(6), step(-6), step(4), step(0)]).start();
  }

  return { shakeStyle: { transform: [{ translateX: x }] }, shake };
}
