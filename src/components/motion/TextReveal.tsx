// 2026-12-15: 텍스트 리빌 (트랜지션 #13)
//  각 줄이 아래 12px에서 올라오며 나타난다 (500ms EASE.out), 다음 줄은 40ms씩 늦게.
//  revealKey가 바뀔 때마다 다시 재생 (예: 단계 단어가 바뀔 때)
//
//  <TextReveal revealKey={word}>
//    <Text>첫 줄</Text>
//    <Text>둘째 줄</Text>
//  </TextReveal>

import React, { useEffect, useRef } from 'react';
import { Animated, StyleProp, ViewStyle } from 'react-native';
import { EASE, DUR, useReducedMotion } from '../../theme/motion';

interface Props {
  children:  React.ReactNode;
  revealKey: string | number;
  style?:    StyleProp<ViewStyle>;
}

function Line({ children, index, revealKey }: { children: React.ReactNode; index: number; revealKey: string | number }) {
  const reduced = useReducedMotion();
  const p = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced) { p.setValue(1); return; }
    p.setValue(0);
    Animated.timing(p, { toValue: 1, duration: DUR.long, delay: index * 40, easing: EASE.out, useNativeDriver: true }).start();
  }, [revealKey, reduced]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Animated.View style={{ opacity: p, transform: [{ translateY: p.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }}>
      {children}
    </Animated.View>
  );
}

export default function TextReveal({ children, revealKey, style }: Props) {
  const lines = React.Children.toArray(children);
  return (
    <Animated.View style={style}>
      {lines.map((c, i) => <Line key={i} index={i} revealKey={revealKey}>{c}</Line>)}
    </Animated.View>
  );
}
