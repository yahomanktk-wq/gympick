// 2026-12-18: 스크롤을 맨 아래까지 내린 상태에서 한 번 더 끌어올리면 콜백 실행 (홈 → 오늘의 오운완)
//
// - iOS: 맨 아래를 넘어 튕기는(bounce) 거리를 progress(0~1)로 알려 주고,
//        threshold를 넘으면 armed=true + 진동 1번, 그 상태로 손을 떼면 실행
// - Android: 튕김이 없어 당긴 거리를 알 수 없음 → 맨 아래에서 시작한 드래그가 끝났는데도
//        위치가 그대로면(더 내려갈 곳이 없는데 밀었음) 실행. atBottom으로 힌트 애니메이션을 띄운다.
// 짧은 시간에 두 번 실행되지 않게 1초 막는다.

import { useCallback, useMemo, useRef, useState } from 'react';
import { Animated, Platform, NativeSyntheticEvent, NativeScrollEvent } from 'react-native';
import * as Haptics from 'expo-haptics';

type ScrollEvt = NativeSyntheticEvent<NativeScrollEvent>;

const BOTTOM_EPS = 4;
const IS_IOS = Platform.OS === 'ios';

export interface OverscrollPull {
  /** iOS: 맨 아래를 넘어 당긴 정도 0~1 (Android는 항상 0) */
  progress: Animated.Value;
  /** iOS: 기준을 넘어 '놓으면 이동' 상태 */
  armed: boolean;
  /** 맨 아래에 닿아 있음 */
  atBottom: boolean;
}

export function useOverscrollToNavigate(onTrigger: () => void, threshold = 60) {
  const progress = useRef(new Animated.Value(0)).current;
  const [armed, setArmed]       = useState(false);
  const [atBottom, setAtBottom] = useState(false);
  const armedRef    = useRef(false);
  const bottomRef   = useRef(false);
  const dragging    = useRef(false);
  const dragStartY  = useRef(0);
  const startedAtBottom = useRef(false);
  const lastFired   = useRef(0);

  const measure = (e: ScrollEvt) => {
    const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
    const over = contentOffset.y + layoutMeasurement.height - contentSize.height;
    return { y: contentOffset.y, over, scrollable: contentSize.height > layoutMeasurement.height };
  };

  const setArmedState = (v: boolean) => {
    if (armedRef.current === v) return;
    armedRef.current = v;
    setArmed(v);
    if (v) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const onScroll = useCallback((e: ScrollEvt) => {
    const { over, scrollable } = measure(e);
    const bottom = scrollable && over >= -BOTTOM_EPS;
    if (bottom !== bottomRef.current) { bottomRef.current = bottom; setAtBottom(bottom); }
    if (IS_IOS) {
      const p = scrollable && over > 0 ? Math.min(over / threshold, 1) : 0;
      progress.setValue(p);
      // 손가락으로 당기는 중에만 armed (손을 뗀 뒤 튕겨 돌아오는 중엔 해제)
      if (dragging.current) setArmedState(p >= 1);
    }
  }, [progress, threshold]);

  const onScrollBeginDrag = useCallback((e: ScrollEvt) => {
    const { y, over, scrollable } = measure(e);
    dragging.current = true;
    dragStartY.current = y;
    startedAtBottom.current = scrollable && over >= -BOTTOM_EPS;
  }, []);

  const onScrollEndDrag = useCallback((e: ScrollEvt) => {
    dragging.current = false;
    const { y, over, scrollable } = measure(e);
    const pushedPastEnd = scrollable && (IS_IOS
      ? (armedRef.current || over >= threshold)
      : startedAtBottom.current && over >= -BOTTOM_EPS && Math.abs(y - dragStartY.current) < 2);
    setArmedState(false);
    if (!pushedPastEnd) return;
    const now = Date.now();
    if (now - lastFired.current < 1000) return;
    lastFired.current = now;
    if (!IS_IOS) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); // iOS는 armed 때 이미 진동
    onTrigger();
  }, [onTrigger, threshold]);

  const pull: OverscrollPull = useMemo(() => ({ progress, armed, atBottom }), [progress, armed, atBottom]);
  return { onScroll, onScrollBeginDrag, onScrollEndDrag, scrollEventThrottle: 16 as const, pull };
}
