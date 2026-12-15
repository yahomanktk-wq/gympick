// 2026-12-15: 토스트 (트랜지션 #17)
//  열기: 아래 16px + 0.97 크기 + 투명 → 제자리, 350ms EASE.out
//  닫기: 같은 상태로 250ms (더 빠르게 내려감)
//  2.2초 뒤 자동으로 닫힘, 탭하면 바로 닫힘

import React, { useEffect, useRef, useState } from 'react';
import { Animated, Text, StyleSheet, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, R } from '../../theme';
import { EASE, DUR, EXIT_SCALE, useReducedMotion } from '../../theme/motion';
import { registerToastHost, type ToastItem } from './toastStore';

const SHOW_MS = 2200;

interface Props {
  /** 화면 아래 버튼 위로 띄울 높이 (기본 96) */
  bottomOffset?: number;
}

export default function ToastHost({ bottomOffset = 96 }: Props) {
  const insets  = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const [item, setItem] = useState<ToastItem | null>(null);
  const p = useRef(new Animated.Value(0)).current;           // 0 = 숨김, 1 = 보임
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function hide() {
    if (timer.current) clearTimeout(timer.current);
    Animated.timing(p, { toValue: 0, duration: reduced ? 0 : DUR.short, easing: EASE.out, useNativeDriver: true })
      .start(({ finished }) => { if (finished) setItem(null); });
  }

  useEffect(() => registerToastHost(t => {
    if (!t) return;
    if (timer.current) clearTimeout(timer.current);
    p.setValue(0);
    setItem(t);
  }), []); // eslint-disable-line react-hooks/exhaustive-deps

  // 2026-12-15 수정: 토스트 뷰가 화면에 붙은 '뒤'에 애니메이션을 시작해야 보인다
  // (붙기 전에 네이티브 애니메이션을 시작하면 투명도 0에 멈춰 안 보이던 문제)
  useEffect(() => {
    if (!item) return;
    Animated.timing(p, { toValue: 1, duration: reduced ? 0 : DUR.base, easing: EASE.out, useNativeDriver: true }).start();
    timer.current = setTimeout(hide, SHOW_MS);
  }, [item?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  if (!item) return null;

  const icon  = item.kind === 'error' ? 'alert-circle' : item.kind === 'info' ? 'information-circle' : 'checkmark-circle';
  const color = item.kind === 'error' ? C.danger : item.kind === 'info' ? C.textSub : C.accent;

  return (
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { justifyContent: 'flex-end', alignItems: 'center' }]}>
      <Animated.View
        style={{
          marginBottom: insets.bottom + bottomOffset,
          opacity: p,
          transform: [
            { translateY: p.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) },
            { scale:      p.interpolate({ inputRange: [0, 1], outputRange: [EXIT_SCALE, 1] }) },
          ],
        }}
      >
        <Pressable style={s.toast} onPress={hide} accessibilityRole="alert">
          <Ionicons name={icon} size={18} color={color} />
          <Text style={s.text} numberOfLines={2}>{item.message}</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  toast: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    maxWidth: 340, paddingHorizontal: 16, paddingVertical: 12,
    borderRadius: R.inner, backgroundColor: C.surfaceHigh,
    borderWidth: StyleSheet.hairlineWidth, borderColor: C.border,
    shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 8,
  },
  text: { color: C.text, fontSize: 14, fontWeight: '600', flexShrink: 1 },
});
