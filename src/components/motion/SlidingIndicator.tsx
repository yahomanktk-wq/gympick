// 2026-12-15: 탭 슬라이딩 (트랜지션 #3)
//  같은 너비 칸이 n개 있는 탭/세그먼트에서, 선택 표시(알약)가 선택한 칸으로 미끄러져 이동한다.
//  250ms EASE.out, 위치는 transform이라 네이티브로 부드럽게.
//  컨테이너(탭 줄)의 첫 번째 자식으로 넣으면 칸들 뒤에 깔린다.
//
//  <View style={탭줄}>
//    <SlidingIndicator count={3} index={i} inset={4} color={C.accent} radius={R.pill} />
//    ...칸들
//  </View>

import React, { useEffect, useRef, useState } from 'react';
import { Animated, View, StyleProp, ViewStyle } from 'react-native';
import { EASE, DUR, useReducedMotion } from '../../theme/motion';

interface Props {
  count:  number;
  /** -1이면 숨김 */
  index:  number;
  /** 탭 줄의 안쪽 여백(padding)과 같게 */
  inset?: number;
  /** 칸 사이 간격 */
  gap?:   number;
  color?: string;
  radius?: number;
  /** 테두리 등 추가 모양 */
  style?: StyleProp<ViewStyle>;
}

export default function SlidingIndicator({ count, index, inset = 0, gap = 0, color, radius = 0, style }: Props) {
  const reduced = useReducedMotion();
  const [w, setW] = useState(0);
  const x = useRef(new Animated.Value(0)).current;
  const placed = useRef(false);

  const itemW = count > 0 && w > 0 ? (w - gap * (count - 1)) / count : 0;

  useEffect(() => {
    if (itemW <= 0 || index < 0) return;
    const to = index * (itemW + gap);
    if (!placed.current || reduced) { x.setValue(to); placed.current = true; return; }
    Animated.timing(x, { toValue: to, duration: DUR.short, easing: EASE.out, useNativeDriver: true }).start();
  }, [index, itemW, gap, reduced]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', top: inset, bottom: inset, left: inset, right: inset }}
      onLayout={e => setW(e.nativeEvent.layout.width)}
    >
      {itemW > 0 && index >= 0 && (
        <Animated.View
          style={[
            { position: 'absolute', top: 0, bottom: 0, left: 0, width: itemW, borderRadius: radius, backgroundColor: color },
            style,
            { transform: [{ translateX: x }] },
          ]}
        />
      )}
    </View>
  );
}
