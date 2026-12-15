// 2026-12-15: 컨페티 버스트 (트랜지션 #4)
//  원점(가운데 위)에서 색종이 조각들이 ±63° 원뿔 방향으로 튀어 올랐다가
//  중력을 받아 포물선으로 떨어지며 돌고, 끝에서 사라진다. 1회 재생.
//  원본은 프레임마다 물리 계산이지만, 앱에서는 조각별 포물선을 미리 계산해
//  하나의 진행값(0→1)으로 네이티브 애니메이션 → 프레임 드랍 없이.
//  신기록·마일스톤처럼 특별한 순간에만 쓴다.

import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { C } from '../../theme';
import { useReducedMotion } from '../../theme/motion';

const COLORS = [C.accent, C.tagMachine.fg, C.tagBrand.fg, C.tagMuscle.fg, C.tagCategory.fg, C.warning, '#ffffff'];
const DURATION = 1800;
const SAMPLES  = 10;

interface Props {
  /** 조각 수 (기본 70) */
  count?: number;
  /** 원점 — 부모 기준 좌표 */
  originX: number;
  originY: number;
}

export default function Confetti({ count = 70, originX, originY }: Props) {
  const reduced = useReducedMotion();
  const t = useRef(new Animated.Value(0)).current;

  const pieces = useMemo(() => Array.from({ length: count }).map(() => {
    const ang   = (-90 + (Math.random() * 2 - 1) * 63) * Math.PI / 180;   // 위쪽 ±63°
    const speed = 6 + Math.random() * 8;                                     // 프레임당 6~14px
    const frames = DURATION / 16.7;
    const vx = Math.cos(ang) * speed, vy = Math.sin(ang) * speed;
    const g = 0.25, drag = 0.985;
    // 프레임 시뮬레이션을 SAMPLES 지점만 기록
    const xs: number[] = [], ys: number[] = [];
    let x = 0, y = 0, cx = vx, cy = vy;
    for (let f = 0, k = 0; f <= frames; f++) {
      if (f >= (frames * k) / SAMPLES) { xs.push(x); ys.push(y); k++; }
      cx *= drag; cy = cy * drag + g; x += cx; y += cy;
    }
    while (xs.length < SAMPLES + 1) { xs.push(x); ys.push(y); }
    return {
      xs, ys,
      w: 5 + Math.random() * 4, h: 7 + Math.random() * 6,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      spin: (Math.random() * 2 - 1) * 900,
    };
  }), [count]);

  useEffect(() => {
    if (reduced) return;
    Animated.timing(t, { toValue: 1, duration: DURATION, easing: Easing.linear, useNativeDriver: true }).start();
  }, [reduced]); // eslint-disable-line react-hooks/exhaustive-deps

  if (reduced) return null;
  const input = Array.from({ length: SAMPLES + 1 }, (_, i) => i / SAMPLES);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((p, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute', left: originX - p.w / 2, top: originY - p.h / 2,
            width: p.w, height: p.h, borderRadius: 1.5, backgroundColor: p.color,
            opacity: t.interpolate({ inputRange: [0, 0.75, 1], outputRange: [1, 1, 0] }),
            transform: [
              { translateX: t.interpolate({ inputRange: input, outputRange: p.xs }) },
              { translateY: t.interpolate({ inputRange: input, outputRange: p.ys }) },
              { rotate:     t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.spin}deg`] }) },
            ],
          }}
        />
      ))}
    </View>
  );
}
