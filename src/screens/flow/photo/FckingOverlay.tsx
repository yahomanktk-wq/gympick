// 2026-12-04: 오운완 레이아웃 I — "F*CKING"
//
//  ┌──────────────────────────────┐
//  │ 닉네임 2026-12-04(Fri)          │  ← MAGAZINE과 같은 글자 크기 (10 / 9)
//  │        F * C K I N G !         │  ← 위로 볼록한 아치 (고정 문구)
//  │                                │
//  │          (사진 영역)            │
//  │                                │
//  │       S H L D R   D A Y        │  ← 아래로 볼록한 아치 ([부위] DAY)
//  │            GYM PICK            │
//  │  [BRAND] [BRAND] [BRAND] ...   │  ← MAGAZINE과 같은 4열 루틴 그리드
//  └──────────────────────────────┘
//
// - 아치 글자는 Alfa Slab One(OFL), react-native-svg의 TextPath로 그린다.
// - 글자색은 사용자가 고른 오버레이 색(tc)을 그대로 쓴다.
// - 부위 단어 규칙은 fckingMuscle.ts 참고 (없으면 아래 아치는 표시하지 않음).

import React, { useRef } from 'react';
import { View, Text, Platform } from 'react-native';
import Svg, { Defs, Path, Text as SvgText, TextPath } from 'react-native-svg';
import GymPickLogo from '../../../components/GymPickLogo';
import { androidFauxBold } from '../../../lib/photoOverlayUtils';
import { fckingDayWord } from './fckingMuscle';

export const FCKING_FONT = 'AlfaSlabOne';

const PAD        = 20;
const LOGO_H     = Math.round(14 * 0.595);           // MAGAZINE 하단 로고와 같은 크기
const LOGO_W     = Math.round(LOGO_H * (2805 / 279));
const COL_COUNT  = 4;
const DIVIDER_W  = 2;
const DIVIDER_GAP = 6;
const DIVIDER_SLOT = DIVIDER_W + DIVIDER_GAP * 2;
const MAX_ROUTINES = 9;

type Props = {
  exercises: { id: string; name: string; brand: string; targetMuscle: string }[];
  logs: Record<string, { weight: number; reps: number }[]>;
  nickname: string;
  timestamp: string;     // "2026-12-04(Fri)_00:37"
  muscleLabel: string;
  tc: string;
  photoW: number;
  photoH: number;
  fontSet: { routine?: string; nickname?: string };
};

// 아치 글자 1줄. bulge='up' → 가운데가 위로 (F*CKING!), 'down' → 가운데가 아래로 (… DAY)
function ArcText({ text, width, bulge, color }: { text: string; width: number; bulge: 'up' | 'down'; color: string }) {
  const idRef = useRef(`fck-arc-${Math.random().toString(36).slice(2, 9)}`);
  const spacing = 2;
  // Alfa Slab One 대문자 평균 폭 ≈ 0.72em — 글자 수에 맞춰 크기를 정해 폭 안에 들어가게 한다.
  const fontSize = Math.min(46, Math.floor((width * 0.86) / (text.length * 0.72 + (text.length * spacing) / 46)));
  const sag   = Math.round(width * 0.13);                   // 아치 깊이
  const r     = (width * width / 4 + sag * sag) / (2 * sag); // 원호 반지름
  const x0 = 0;
  const x1 = width;
  let height: number;
  let d: string;
  if (bulge === 'up') {
    const yEnd = sag + fontSize + 4;                         // 양 끝 높이 (가운데는 sag만큼 위)
    height = yEnd + 6;
    d = `M ${x0} ${yEnd} A ${r} ${r} 0 0 1 ${x1} ${yEnd}`;
  } else {
    const yEnd = fontSize + 4;                               // 양 끝 높이 (가운데는 sag만큼 아래)
    height = yEnd + sag + 6;
    d = `M ${x0} ${yEnd} A ${r} ${r} 0 0 0 ${x1} ${yEnd}`;
  }
  return (
    <Svg width={width} height={height}>
      <Defs>
        <Path id={idRef.current} d={d} fill="none" />
      </Defs>
      <SvgText fill={color} fontFamily={FCKING_FONT} fontSize={fontSize} letterSpacing={spacing} textAnchor="middle">
        <TextPath href={`#${idRef.current}`} startOffset="50%">
          {text}
        </TextPath>
      </SvgText>
    </Svg>
  );
}

export default function FckingOverlay({ exercises, logs, nickname, timestamp, muscleLabel, tc, photoW, fontSet }: Props) {
  const innerW = photoW - PAD * 2;
  const COL_W  = Math.floor((innerW - DIVIDER_SLOT * (COL_COUNT - 1)) / COL_COUNT);
  const GRID_W = COL_W * COL_COUNT + DIVIDER_SLOT * (COL_COUNT - 1);
  const dateLabel = timestamp.split('_')[0];
  const dayWord   = fckingDayWord(muscleLabel);
  const bold = (w: '600' | '700' | '900') => (Platform.OS === 'android' ? undefined : w);

  const shown = exercises.slice(0, MAX_ROUTINES);
  const rows: (typeof shown)[] = [];
  for (let i = 0; i < shown.length; i += COL_COUNT) rows.push(shown.slice(i, i + COL_COUNT));

  return (
    <>
      {/* 좌상단: 닉네임 + 날짜(요일) — MAGAZINE 글자 크기 */}
      <View style={{ position: 'absolute', top: PAD - 6, left: PAD - 6, right: PAD, flexDirection: 'row', alignItems: 'baseline' }}>
        <Text
          style={{ fontSize: 10, fontWeight: bold('900'), color: tc, letterSpacing: 0.3, fontFamily: fontSet.nickname, ...androidFauxBold(tc) }}
          numberOfLines={1}
        >
          {nickname}
        </Text>
        <Text
          style={{ fontSize: 9, fontWeight: bold('600'), color: tc, opacity: 0.85, marginLeft: 5, fontFamily: fontSet.nickname, ...androidFauxBold(tc) }}
          numberOfLines={1}
        >
          {dateLabel}
        </Text>
      </View>

      {/* 위쪽 아치: F*CKING! (고정) */}
      <View style={{ position: 'absolute', top: PAD + 18, left: PAD, right: PAD, alignItems: 'center' }}>
        <ArcText text="F*CKING!" width={innerW} bulge="up" color={tc} />
      </View>

      {/* 하단 고정(bottom anchor): [부위] DAY 아치 → GYM PICK → 4열 루틴. 루틴이 늘면 위로 밀려 올라간다 */}
      <View style={{ position: 'absolute', left: PAD, right: PAD, bottom: PAD, alignItems: 'center' }}>
        {dayWord && <ArcText text={`${dayWord} DAY`} width={innerW} bulge="down" color={tc} />}

        <View style={{ marginTop: 2, marginBottom: 14 }}>
          <GymPickLogo color={tc} width={LOGO_W} height={LOGO_H} />
        </View>

        <View style={{ width: GRID_W }}>
          {rows.map((row, ri) => (
            <View key={ri} style={{ flexDirection: 'row', marginBottom: 10 }}>
              {row.map((ex, ci) => {
                const sets = logs[ex.id] ?? [];
                return (
                  <React.Fragment key={ex.id}>
                    {ci > 0 && (
                      <View style={{ width: DIVIDER_W, alignSelf: 'stretch', backgroundColor: tc + '55', marginHorizontal: DIVIDER_GAP }} />
                    )}
                    <View style={{ width: COL_W }}>
                      {!!ex.brand && <Text
                        style={{ fontSize: 7, fontWeight: bold('700'), color: tc, opacity: 0.75, letterSpacing: 0.2, fontFamily: fontSet.routine, textAlign: 'center', ...androidFauxBold(tc) }}
                        numberOfLines={1}
                      >
                        {`[${ex.brand.toUpperCase()}]`}
                      </Text>}
                      <Text
                        style={{ fontSize: 8, fontWeight: bold('900'), color: tc, marginBottom: 2, fontFamily: fontSet.routine, textAlign: 'center', ...androidFauxBold(tc) }}
                        numberOfLines={2}
                      >
                        {ex.name.toUpperCase()}
                      </Text>
                      {sets.map((st, si) => (
                        <Text
                          key={si}
                          style={{ fontSize: 7, fontWeight: bold('600'), color: tc, opacity: 0.85, fontFamily: fontSet.routine, textAlign: 'center', ...androidFauxBold(tc) }}
                        >
                          {`S${si + 1} ${st.weight}kg × ${st.reps}`}
                        </Text>
                      ))}
                    </View>
                  </React.Fragment>
                );
              })}
            </View>
          ))}
          {exercises.length > MAX_ROUTINES && (
            <Text style={{ fontSize: 9, fontWeight: '700', color: tc, opacity: 0.6, textAlign: 'center' }}>
              {`+${exercises.length - MAX_ROUTINES} more...`}
            </Text>
          )}
        </View>
      </View>
    </>
  );
}
