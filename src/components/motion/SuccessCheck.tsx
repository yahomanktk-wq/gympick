// 2026-12-15: 성공 체크 (트랜지션 #7)
//  원: 아래 40px에서 살짝 튀어 오르며(EASE.overshoot) 80° 돌던 게 풀리고 나타남, 500ms
//  체크: 80ms 뒤 500ms 동안 선이 그려짐 (stroke-dashoffset)
//  색: 앱 강조색(C.accent) 원 + 배경색 체크

import React, { useEffect, useRef } from 'react';
import { Animated } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { C } from '../../theme';
import { EASE, DUR, useReducedMotion } from '../../theme/motion';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const CHECK_LEN = 16;

interface Props {
  size?: number;
  /** false면 애니메이션 없이 완료 상태로 (다시 보기 화면 등) */
  animate?: boolean;
  delay?: number;
}

export default function SuccessCheck({ size = 28, animate = true, delay = 0 }: Props) {
  const reduced = useReducedMotion();
  const still   = !animate || reduced;
  const circle  = useRef(new Animated.Value(still ? 1 : 0)).current;
  const rise    = useRef(new Animated.Value(still ? 1 : 0)).current;
  const draw    = useRef(new Animated.Value(still ? 1 : 0)).current;

  useEffect(() => {
    if (still) { circle.setValue(1); rise.setValue(1); draw.setValue(1); return; }
    Animated.parallel([
      Animated.timing(circle, { toValue: 1, duration: DUR.long, delay, easing: EASE.out,       useNativeDriver: true }),
      Animated.timing(rise,   { toValue: 1, duration: DUR.long, delay, easing: EASE.overshoot, useNativeDriver: true }),
      Animated.timing(draw,   { toValue: 1, duration: DUR.long, delay: delay + 80, easing: EASE.out, useNativeDriver: false }),
    ]).start();
  }, [still]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Animated.View
      style={{
        width: size, height: size, borderRadius: size / 2, backgroundColor: C.accent,
        alignItems: 'center', justifyContent: 'center',
        opacity: circle,
        transform: [
          { translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) },
          { rotate:     circle.interpolate({ inputRange: [0, 1], outputRange: ['80deg', '0deg'] }) },
        ],
      }}
      accessibilityLabel="완료"
    >
      <Svg width={size * 0.62} height={size * 0.62} viewBox="0 0 24 24">
        <AnimatedPath
          d="M6.5 12.5 L10.5 16.5 L17.5 8.5"
          stroke={C.bg}
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          strokeDasharray={CHECK_LEN}
          strokeDashoffset={draw.interpolate({ inputRange: [0, 1], outputRange: [CHECK_LEN, 0] })}
        />
      </Svg>
    </Animated.View>
  );
}
