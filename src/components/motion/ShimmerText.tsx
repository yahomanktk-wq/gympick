// 2026-12-15: 쉬머 텍스트 (트랜지션 #14)
//  '진행 중' 문구 위로 밝은 띠가 왼쪽 → 오른쪽으로 계속 훑고 지나간다 (2초, 일정한 속도).
//  어두운 화면이라 원본과 반대로: 흐린 글자(baseColor) 위에 밝은 글자(highlightColor)가 지나감.
//  글자마다 밝은 층의 투명도만 움직여서 네이티브로 부드럽게.

import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Text, TextStyle, View, StyleProp } from 'react-native';
import { C } from '../../theme';
import { useReducedMotion } from '../../theme/motion';

interface Props {
  text: string;
  style?: StyleProp<TextStyle>;
  baseColor?: string;
  highlightColor?: string;
}

const BAND = 0.18;   // 띠 너비 (전체 대비)

export default function ShimmerText({ text, style, baseColor = C.textSub, highlightColor = C.text }: Props) {
  const reduced = useReducedMotion();
  const t = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: 2000, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [reduced]); // eslint-disable-line react-hooks/exhaustive-deps

  if (reduced) return <Text style={[style, { color: highlightColor }]}>{text}</Text>;

  const chars = Array.from(text);
  const n = chars.length;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }} accessible accessibilityLabel={text}>
      {chars.map((ch, i) => {
        // 띠가 -BAND ~ 1+BAND 범위를 지나가므로 이 글자 위치(0~1)를 그 범위로 환산
        const pos = (i + 0.5) / n;
        const center = (pos + BAND) / (1 + BAND * 2);
        const half = BAND / (1 + BAND * 2);
        // pos가 0~1 안쪽이라 0 < a < center < b < 1 이 항상 성립
        const a = center - half, b = center + half;
        return (
          <View key={i}>
            <Text style={[style, { color: baseColor }]}>{ch}</Text>
            <Animated.Text
              style={[style, { color: highlightColor, position: 'absolute', left: 0, top: 0,
                opacity: t.interpolate({ inputRange: [0, a, center, b, 1], outputRange: [0, 0, 1, 0, 0] }) }]}
            >
              {ch}
            </Animated.Text>
          </View>
        );
      })}
    </View>
  );
}
