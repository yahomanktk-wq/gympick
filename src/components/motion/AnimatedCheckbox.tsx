// 2026-12-15: 체크박스 (트랜지션 #20)
//  체크: 박스가 강조색으로 채워지고(150ms) 체크 선이 그려짐(350ms)
//  해제: 더 빠르게 지워짐(150ms)

import React, { useEffect, useRef } from 'react';
import { Animated } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { C } from '../../theme';
import { EASE, DUR, useReducedMotion } from '../../theme/motion';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const LEN = 14;

interface Props { checked: boolean; size?: number }

export default function AnimatedCheckbox({ checked, size = 20 }: Props) {
  const reduced = useReducedMotion();
  const fill = useRef(new Animated.Value(checked ? 1 : 0)).current;
  const draw = useRef(new Animated.Value(checked ? 1 : 0)).current;

  useEffect(() => {
    const to = checked ? 1 : 0;
    if (reduced) { fill.setValue(to); draw.setValue(to); return; }
    Animated.parallel([
      Animated.timing(fill, { toValue: to, duration: DUR.fast, easing: EASE.out, useNativeDriver: false }),
      Animated.timing(draw, { toValue: to, duration: checked ? DUR.base : DUR.fast, easing: EASE.out, useNativeDriver: false }),
    ]).start();
  }, [checked, reduced]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Animated.View
      style={{
        width: size, height: size, borderRadius: Math.round(size * 0.25), borderWidth: 1.5,
        alignItems: 'center', justifyContent: 'center',
        borderColor:     fill.interpolate({ inputRange: [0, 1], outputRange: [C.textDim, C.accent] }),
        backgroundColor: fill.interpolate({ inputRange: [0, 1], outputRange: ['rgba(200,255,87,0)', C.accent] }),
      }}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
    >
      <Svg width={size * 0.75} height={size * 0.75} viewBox="0 0 24 24">
        <AnimatedPath
          d="M6 12.5 L10 16.5 L18 8"
          stroke={C.bg}
          strokeWidth={3.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          strokeDasharray={LEN + 4}
          strokeDashoffset={draw.interpolate({ inputRange: [0, 1], outputRange: [LEN + 4, 0] })}
        />
      </Svg>
    </Animated.View>
  );
}
