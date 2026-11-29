// 2026-11-29: 오운완 사진 레이아웃 H "Cards"
//
// Magazine(E)과 같은 틀(왼쪽 세로 "닉네임 | 일시", 오른쪽 GYM PICK 박스) +
// 하단에 오늘 수행한 머신의 MachineCard를 가로로 배치한다.
//  - 카드 크기 고정, 한 줄에 PER_ROW개, 넘치면 다음 줄로 (왼쪽 정렬, 왼쪽부터 채움)
//  - 카드마다 -5° / +5° 번갈아 기울이고, 옆 카드와 너비의 5%씩, 윗줄과 높이의 10%씩 겹친다
//  - 타겟 부위·닉네임·일시는 사용자가 고른 폰트 세트를 따르고, 머신카드는 MachineCard 고유 폰트 그대로
//  - MachineCard는 구조 변경 없이 원래 크기로 그린 뒤 scale로 줄인다 (작은 width에서 글자가 깨지지 않게)
//
// PostWorkoutLogModal과의 순환 import를 피하려고 폰트 세트·로고 색은 props로 받는다.

import React from 'react';
import { View, Text, Platform } from 'react-native';
import MachineCard, { type MachineCardMachine } from '../../../components/MachineCard';
import MachineCardBorder from '../../../components/MachineCardBorder';
import GymPickLogo from '../../../components/GymPickLogo';
import { androidFauxBold } from '../../../lib/photoOverlayUtils';

export interface CardsOverlayFontSet {
  muscle: string | undefined;
  nickname: string | undefined;
}

interface Props {
  machines: MachineCardMachine[];
  nickname: string;
  timestamp: string;
  muscleLabel: string;
  tc: string;
  logoColor: string;
  photoW: number;
  photoH: number;
  fontSet: CardsOverlayFontSet;
}

const PAD          = 20;    // 다른 레이아웃의 OVERLAY_PAD와 동일
const PER_ROW      = 5;     // 한 줄 카드 수 (카드 크기 고정)
const MAX_ROWS     = 3;     // 이보다 많으면 마지막에 +N
const OVERLAP      = 0.05;  // 옆 카드와 겹치는 비율
const TILT_DEG     = 5;     // 좌우 번갈아 기울이는 각도
const ROW_OVERLAP  = 0.10;  // 윗줄과 세로로 겹치는 비율 (카드 높이 기준)
const RENDER_W     = 150;   // MachineCard를 실제로 그리는 너비 (grid 기본 크기 근처)
const CARD_RATIO   = 16 / 9;

export default function MachineCardsOverlay({
  machines, nickname, timestamp, muscleLabel, tc, logoColor, photoW, fontSet,
}: Props) {
  // ── 카드 크기: 한 줄에 PER_ROW개가 겹침 포함으로 딱 들어가도록 (기울기 여유 6px)
  const availW = photoW - PAD * 2 - 6;
  const cardW  = Math.floor(availW / (1 + (PER_ROW - 1) * (1 - OVERLAP)));
  const cardH  = Math.round(cardW * CARD_RATIO);
  const step   = cardW * (1 - OVERLAP);
  const scale  = cardW / RENDER_W;
  const renderH = Math.round(RENDER_W * CARD_RATIO);

  const maxCards = PER_ROW * MAX_ROWS;
  const shown    = machines.slice(0, maxCards);
  const hidden   = machines.length - shown.length;
  const rows: MachineCardMachine[][] = [];
  for (let i = 0; i < shown.length; i += PER_ROW) rows.push(shown.slice(i, i + PER_ROW));

  // ── 왼쪽 세로 "닉네임 | 일시" / 오른쪽 GYM PICK 박스 — Magazine(E)과 같은 치수
  const SIDE_THICK = 13;
  const SIDE_LEN   = 260;
  const SIDE_EDGE_GAP = 8;
  const BOX_SIDE_PAD = 15, BOX_TOP_GAP = 12, BOX_BOTTOM_GAP = 9, BOX_TOP_OFFSET = 48;
  const LOGO_H = 9;
  const LOGO_W = Math.round(LOGO_H * (2805 / 279));
  const LOGO_BOX_W = LOGO_H + BOX_SIDE_PAD * 2;
  const LOGO_BOX_H = LOGO_W + BOX_TOP_GAP + BOX_BOTTOM_GAP;
  const LOGO_LEFT_SHIFT = 3;
  const logoVisualLeft = (LOGO_BOX_W - LOGO_H) / 2 - LOGO_LEFT_SHIFT;
  const logoVisualTop  = LOGO_BOX_H - BOX_BOTTOM_GAP - LOGO_W;
  const logoPreLeft = logoVisualLeft + LOGO_H / 2 - LOGO_W / 2;
  const logoPreTop  = logoVisualTop  + LOGO_W / 2 - LOGO_H / 2;

  const pureLabel = muscleLabel.replace(/_?day$/i, '').replace(/\s*day$/i, '').trim() || muscleLabel;
  const bold = (w: '600' | '900') => (Platform.OS === 'android' ? undefined : w);

  return (
    <>
      {/* 왼쪽 위: 닉네임 | 일시 (세로) */}
      <View style={{ position: 'absolute', left: SIDE_EDGE_GAP, top: SIDE_EDGE_GAP, width: SIDE_THICK, height: SIDE_LEN, overflow: 'hidden' }}>
        <View
          style={{
            position: 'absolute', width: SIDE_LEN, height: SIDE_THICK,
            left: (SIDE_THICK - SIDE_LEN) / 2, top: (SIDE_LEN - SIDE_THICK) / 2,
            transform: [{ rotate: '90deg' }], flexDirection: 'row', alignItems: 'center',
          }}
        >
          <Text style={{ fontSize: 10, fontWeight: bold('900'), color: tc, letterSpacing: 0.3, fontFamily: fontSet.nickname, ...androidFauxBold(tc) }} numberOfLines={1}>
            {nickname}
          </Text>
          <Text style={{ fontSize: 10, color: tc, opacity: 0.6, marginHorizontal: 5, fontFamily: fontSet.nickname }}>|</Text>
          <Text style={{ fontSize: 9, fontWeight: bold('600'), color: tc, opacity: 0.85, fontFamily: fontSet.nickname, ...androidFauxBold(tc) }} numberOfLines={1}>
            {timestamp}
          </Text>
        </View>
      </View>

      {/* 오른쪽 위: GYM PICK 박스 */}
      <View style={{ position: 'absolute', top: BOX_TOP_OFFSET, right: 0, width: LOGO_BOX_W, height: LOGO_BOX_H, backgroundColor: tc, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', left: logoPreLeft, top: logoPreTop, transform: [{ rotate: '90deg' }] }}>
          <GymPickLogo color={logoColor} width={LOGO_W} height={LOGO_H} />
        </View>
      </View>

      {/* 하단: 타겟 부위 + 머신카드 (아래 기준 배치라 줄이 늘면 위로 올라간다) */}
      <View style={{ position: 'absolute', left: PAD, right: PAD, bottom: PAD }}>
        <Text
          style={{ fontSize: 32, color: tc, fontFamily: fontSet.muscle, letterSpacing: -1, marginBottom: 10, textAlign: 'center' }}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.5}
        >
          {pureLabel}
        </Text>

        {rows.map((row, ri) => (
          <View key={ri} style={{ height: cardH, marginTop: ri === 0 ? 0 : -Math.round(cardH * ROW_OVERLAP) }}>
            {row.map((m, ci) => {
              const idx = ri * PER_ROW + ci;
              const deg = idx % 2 === 0 ? -TILT_DEG : TILT_DEG;
              return (
                <View
                  key={`${m.id}-${idx}`}
                  style={{
                    position: 'absolute',
                    left: 3 + ci * step,
                    top: 0,
                    width: cardW,
                    height: cardH,
                    transform: [{ rotate: `${deg}deg` }],
                  }}
                >
                  <View
                    style={{
                      position: 'absolute',
                      width: RENDER_W,
                      height: renderH,
                      left: (cardW - RENDER_W) / 2,
                      top: (cardH - renderH) / 2,
                      transform: [{ scale }],
                    }}
                  >
                    <MachineCardBorder width={RENDER_W}>
                      <MachineCard machine={m} variant="grid" width={RENDER_W} autoplay={false} />
                    </MachineCardBorder>
                  </View>
                </View>
              );
            })}
          </View>
        ))}

        {hidden > 0 && (
          <Text style={{ fontSize: 10, fontWeight: bold('900'), color: tc, opacity: 0.8, marginTop: 4, ...androidFauxBold(tc) }}>
            {`+${hidden}`}
          </Text>
        )}
      </View>
    </>
  );
}
