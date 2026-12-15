// 2026-12-15: 아이콘 스왑 (트랜지션 #6)
//  두 아이콘을 같은 자리에 겹쳐 두고, 바뀔 때 나가는 쪽은 0.25 크기로 줄며 사라지고
//  들어오는 쪽은 커지며 나타난다 → 하나가 변신하는 것처럼 보임. 250ms EASE.inOut

import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EASE, DUR, useReducedMotion } from '../../theme/motion';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

interface Props {
  on: boolean;
  onIcon: IconName;
  offIcon: IconName;
  onColor: string;
  offColor: string;
  size?: number;
}

export default function IconSwap({ on, onIcon, offIcon, onColor, offColor, size = 18 }: Props) {
  const reduced = useReducedMotion();
  const p = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(p, { toValue: on ? 1 : 0, duration: reduced ? 0 : DUR.short, easing: EASE.inOut, useNativeDriver: true }).start();
  }, [on, reduced]); // eslint-disable-line react-hooks/exhaustive-deps

  const layer = (v: Animated.AnimatedInterpolation<number> | Animated.Value) => ({
    position: 'absolute' as const,
    opacity: v,
    transform: [{ scale: (v as Animated.Value).interpolate({ inputRange: [0, 1], outputRange: [0.25, 1] }) }],
  });
  const off = p.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={layer(off)}><Ionicons name={offIcon} size={size} color={offColor} /></Animated.View>
      <Animated.View style={layer(p)}><Ionicons name={onIcon} size={size} color={onColor} /></Animated.View>
    </View>
  );
}
