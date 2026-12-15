// 2026-12-02: 화면 왼쪽 가장자리에서 오른쪽으로 쓸면 이전 단계로 (운동일지 작성 모달)
//
// 운동일지 작성은 한 모달 안에서 단계만 바뀌어서, iOS 기본 '쓸어서 뒤로가기'가 동작하지 않는다.
// 왼쪽 끝(EDGE_W) 안에서 시작해 오른쪽으로 충분히(TRIGGER_DX) 쓸면 onBack을 부른다.
//  - 화면 가운데에서 시작한 가로 스크롤(필터칩, 무게 프리셋 등)과 겹치지 않도록 가장자리에서만 동작
//  - 쓰는 동안 화면이 손가락을 따라 살짝 밀려서 뒤로 간다는 걸 알 수 있게 한다
//  - 안드로이드 제스처 내비게이션은 시스템이 가장자리 스와이프를 먼저 가져가 같은 뒤로(onRequestClose)로 처리하고,
//    버튼 내비게이션 기기에서는 이 처리가 동작한다

import React, { useMemo, useRef } from 'react';
import { Animated, PanResponder, View } from 'react-native';
import * as Haptics from 'expo-haptics';

const EDGE_W     = 28;
const TRIGGER_DX = 80;
const MAX_SHIFT  = 120;

interface Props {
  enabled:  boolean;
  onBack:   () => void;
  children: React.ReactNode;
}

export default function EdgeSwipeBack({ enabled, onBack, children }: Props) {
  const shift = useRef(new Animated.Value(0)).current;
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  // 2026-12-11 버그 수정: 응답자(responder)가 정해지기 전에는 g.x0가 0으로 들어와
  //   'g.x0 <= EDGE_W'가 항상 참이 됐다 → 무게/횟수 가로 스크롤을 오른쪽으로 밀어도 뒤로 가던 문제.
  //   손가락을 댄 실제 시작 위치(moveX - dx)로 가장자리 여부를 판단한다.
  const responder = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_e, g) =>
      enabledRef.current &&
      g.moveX - g.dx <= EDGE_W &&
      g.dx > 8 &&
      Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
    onPanResponderMove: (_e, g) => {
      shift.setValue(Math.max(0, Math.min(MAX_SHIFT, g.dx * 0.5)));
    },
    onPanResponderRelease: (_e, g) => {
      const go = g.dx >= TRIGGER_DX || g.vx > 0.8;
      Animated.timing(shift, { toValue: 0, duration: 160, useNativeDriver: true }).start();
      if (go) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onBackRef.current();
      }
    },
    onPanResponderTerminate: () => {
      Animated.timing(shift, { toValue: 0, duration: 160, useNativeDriver: true }).start();
    },
    onPanResponderTerminationRequest: () => false,
  }), [shift]);

  return (
    <View style={{ flex: 1 }} {...responder.panHandlers}>
      <Animated.View style={{ flex: 1, transform: [{ translateX: shift }] }}>
        {children}
      </Animated.View>
    </View>
  );
}
