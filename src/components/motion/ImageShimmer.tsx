// 2026-12-15: 이미지 로딩 쉬머 (트랜지션 #15 '오가닉 쉬머'를 단순화)
//  사진이 뜨기 전까지 자리표시 위로 옅은 빛 띠가 대각선으로 천천히 훑고 지나간다.
//  부모는 overflow: 'hidden' 이어야 띠가 밖으로 안 나간다.
//  tone='light' = 흰 바탕(머신 썸네일), 'dark' = 어두운 바탕

import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useReducedMotion } from '../../theme/motion';

export default function ImageShimmer({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  const reduced = useReducedMotion();
  const [w, setW] = useState(0);
  const t = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduced || w === 0) return;
    const loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: 1600, easing: Easing.bezier(0.4, 0, 0.2, 1), useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [reduced, w]); // eslint-disable-line react-hooks/exhaustive-deps

  const band = tone === 'light' ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.07)';
  const base = tone === 'light' ? '#F1F1F4' : 'rgba(255,255,255,0.03)';

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: base }]} onLayout={e => setW(e.nativeEvent.layout.width)}>
      {!reduced && w > 0 && (
        <Animated.View
          style={{
            position: 'absolute', top: -w * 0.5, bottom: -w * 0.5, width: w * 0.8,
            transform: [
              { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [-w, w * 1.2] }) },
              { rotate: '20deg' },
            ],
          }}
        >
          <LinearGradient colors={['transparent', band, 'transparent']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ flex: 1 }} />
        </Animated.View>
      )}
    </View>
  );
}
