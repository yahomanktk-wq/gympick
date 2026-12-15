// 2026-12-15: 좋아요 하트 (트랜지션 #18)
//  누를 때: 하트가 1 → 0.8 → 1로 톡 튐 (350ms, EASE.pop)
//  좋아요가 될 때만: 작은 점 8개가 둥글게 20px 퍼지며 600ms 동안 사라짐
//  색은 기존 하트 색(C.danger) 그대로

import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C } from '../../theme';
import { EASE, DUR, useReducedMotion } from '../../theme/motion';

const DOTS = 8;
const DOT  = 2.5;
const DIST = 20;

interface Props {
  filled: boolean;
  size?: number;
  /** 값이 바뀔 때마다 팝 애니메이션 (누른 횟수 등) */
  popKey: number;
  /** 이번 팝에서 점을 퍼뜨릴지 (좋아요가 될 때만 true) */
  burst: boolean;
  outlineColor?: string;
}

export default function LikeHeart({ filled, size = 22, popKey, burst, outlineColor = C.textSub }: Props) {
  const reduced = useReducedMotion();
  const pop  = useRef(new Animated.Value(1)).current;
  const dots = useRef(new Animated.Value(0)).current;
  const first = useRef(true);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (reduced) return;
    pop.setValue(0.8);
    Animated.timing(pop, { toValue: 1, duration: DUR.base, easing: EASE.pop, useNativeDriver: true }).start();
    if (burst) {
      dots.setValue(0);
      Animated.timing(dots, { toValue: 1, duration: DUR.slow, easing: EASE.out, useNativeDriver: true }).start();
    }
  }, [popKey]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {Array.from({ length: DOTS }).map((_, i) => {
        const a = (Math.PI * 2 * i) / DOTS;
        return (
          <Animated.View
            key={i}
            pointerEvents="none"
            style={{
              position: 'absolute', width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: C.danger,
              opacity: dots.interpolate({ inputRange: [0, 0.05, 1], outputRange: [0, 1, 0] }),
              transform: [
                { translateX: dots.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(a) * DIST] }) },
                { translateY: dots.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(a) * DIST] }) },
              ],
            }}
          />
        );
      })}
      <Animated.View style={{ transform: [{ scale: pop }] }}>
        <Ionicons name={filled ? 'heart' : 'heart-outline'} size={size} color={filled ? C.danger : outlineColor} />
      </Animated.View>
    </View>
  );
}
