// 2026-12-15: 숫자 팝인 (트랜지션 #2)
//  바뀐 자릿수만 움직인다. 이전 숫자는 위로 빠져나가고(155ms),
//  새 숫자는 아래(0.52em)에서 0.7 → 1.03 → 1 크기로 튀어 오른다(600ms).
//  바뀐 자릿수가 여러 개면 왼쪽부터 40ms 간격 (첫 지연 50ms).
//  자릿수 위치는 오른쪽 끝 기준으로 맞춘다 (9 → 10처럼 길이가 바뀌어도 일의 자리끼리 비교).

import React, { useEffect, useRef } from 'react';
import { Animated, Text, View, StyleProp, TextStyle, StyleSheet } from 'react-native';
import { EASE, DUR, useReducedMotion } from '../../theme/motion';

interface SlotProps {
  ch:       string;
  delay:    number;
  fontSize: number;
  style:    StyleProp<TextStyle>;
  reduced:  boolean;
}

function DigitSlot({ ch, delay, fontSize, style, reduced }: SlotProps) {
  const prevCh = useRef(ch);
  const shown  = useRef(ch);
  const inP    = useRef(new Animated.Value(1)).current;   // 새 숫자 진행
  const outP   = useRef(new Animated.Value(1)).current;   // 이전 숫자 퇴장 진행 (1 = 끝남)
  const [, force] = React.useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    if (ch === shown.current) return;
    prevCh.current = shown.current;
    shown.current  = ch;
    if (reduced) { inP.setValue(1); outP.setValue(1); force(); return; }
    inP.setValue(0); outP.setValue(0);
    force();
    Animated.parallel([
      Animated.timing(outP, { toValue: 1, duration: 155, easing: EASE.out, useNativeDriver: true }),
      Animated.timing(inP,  { toValue: 1, duration: DUR.slow, delay, easing: EASE.out, useNativeDriver: true }),
    ]).start();
  }, [ch]); // eslint-disable-line react-hooks/exhaustive-deps

  const rise = fontSize * 0.52;
  return (
    <View>
      <Animated.Text
        style={[style, {
          opacity: inP.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0, 1, 1] }),
          transform: [
            { translateY: inP.interpolate({ inputRange: [0, 1], outputRange: [rise, 0] }) },
            { scale:      inP.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0.7, 1.03, 1] }) },
          ],
        }]}
      >
        {ch}
      </Animated.Text>
      <Animated.Text
        pointerEvents="none"
        style={[style, StyleSheet.absoluteFill, {
          opacity: outP.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
          transform: [{ translateY: outP.interpolate({ inputRange: [0, 1], outputRange: [0, -rise] }) }],
        }]}
      >
        {prevCh.current}
      </Animated.Text>
    </View>
  );
}

interface Props {
  value: string;
  /** 글자 모양 (width·textAlign은 바깥 View로) */
  style?: StyleProp<TextStyle>;
  /** 튀어 오르는 거리 계산용 */
  fontSize: number;
}

export default function AnimatedNumber({ value, style, fontSize }: Props) {
  const reduced = useReducedMotion();
  const prev = useRef(value);
  const chars = value.split('');

  // 오른쪽 끝 기준으로 이전 값과 비교해 바뀐 자릿수에만 지연 순서를 매김
  const old = prev.current.padStart(chars.length, ' ');
  let order = 0;
  const delays = chars.map((c, i) => {
    const oc = old.slice(old.length - chars.length)[i];
    return c !== oc ? 50 + 40 * order++ : 0;
  });
  useEffect(() => { prev.current = value; }, [value]);

  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
      {chars.map((c, i) => (
        <DigitSlot
          key={chars.length - i}            // 오른쪽에서 몇 번째 자리인지로 고정
          ch={c}
          delay={delays[i]}
          fontSize={fontSize}
          style={style}
          reduced={reduced}
        />
      ))}
    </View>
  );
}
