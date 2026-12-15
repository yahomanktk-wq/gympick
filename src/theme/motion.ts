// 2026-12-15: 앱 공통 움직임 값 (트랜지션 20개 분석 → 짐픽 적용)
//
// 원칙
//  - 거의 모든 트랜지션은 EASE_OUT 하나로: 빠르게 시작해서 길고 부드럽게 끝남
//  - 짧게: 150~500ms
//  - 사라질 때 0으로 꺼지지 않고 0.97 정도로 살짝 작아짐 (앱에서는 블러 대신 크기·위치·투명도)
//  - 기기 '동작 줄이기'가 켜져 있으면 움직임 없이 바로 결과 상태로 (useReducedMotion)
//
// 색·모서리·글자(C, R, T)는 theme/index.ts 그대로. 여기는 '움직임'만 모은다.

import { useEffect, useState } from 'react';
import { AccessibilityInfo, Easing } from 'react-native';

export const EASE = {
  /** 기본: cubic-bezier(0.22, 1, 0.36, 1) */
  out:      Easing.bezier(0.22, 1, 0.36, 1),
  /** 대칭 (아이콘 교체·크로스페이드) */
  inOut:    Easing.bezier(0.42, 0, 0.58, 1),
  /** 살짝 튀어나왔다 돌아옴 (성공 원, 드롭다운) */
  overshoot: Easing.bezier(0.34, 1.35, 0.64, 1),
  /** 스프링처럼 펼침 (카드 스택) */
  spring:   Easing.bezier(0.34, 1.5, 0.64, 1),
  /** 톡 튀는 팝 (하트) */
  pop:      Easing.bezier(0.34, 1.96, 0.64, 1),
  linear:   Easing.linear,
} as const;

export const DUR = {
  fast:   150,
  short:  250,
  base:   350,
  long:   500,
  slow:   600,
} as const;

/** 사라질 때/들어오기 전 크기 */
export const EXIT_SCALE = 0.97;

/** 기기 접근성 '동작 줄이기' 설정 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then(v => { if (alive) setReduced(!!v); }).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', v => setReduced(!!v));
    return () => { alive = false; sub?.remove?.(); };
  }, []);
  return reduced;
}
