// 2026-12-22: 오운완 인증샷 위 '표시할 정보' 한 줄 (연속 운동 · 헬스장 · 체중·키)
//
// 9개 레이아웃 안을 각각 고치지 않고, 레이아웃마다 비어 있는 자리에 같은 모양의 줄을 얹는다.
// 위치는 아래 ANCHOR 표 한 곳에서만 조정한다 (닉네임·날짜 근처 위주).
// 글자색은 레이아웃 글자색(tc), 글꼴은 그 레이아웃의 닉네임 글꼴을 따른다.
import React from 'react';
import { Platform, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { LayoutType } from '../PostWorkoutLogModal';
import type { OunwanInfoPart } from '../../../lib/ounwanInfo';

const PAD = 20;   // OVERLAY_PAD와 같은 값

type Anchor =
  | { kind: 'h'; top: number; left?: number; right?: number; align: 'left' | 'right' | 'center'; size?: number }
  | { kind: 'v'; left: number; top: number; len: number };   // 세로(90° 회전) 줄 — 왼쪽 세로 띠 레이아웃용

const ANCHOR: Record<LayoutType, Anchor> = {
  a: { kind: 'h', top: PAD + 34, right: PAD + 8, align: 'right' },          // Classic: 오른쪽 위 닉네임·날짜 아래
  b: { kind: 'h', top: PAD + 22, left: PAD, align: 'left' },                // Simple: 왼쪽 위 닉네임 아래
  c: { kind: 'h', top: PAD + 16, left: PAD, align: 'left', size: 9 },       // Card: 닉네임 아래 (부위 제목 위)
  d: { kind: 'h', top: PAD + 22, left: PAD, align: 'left' },                // Impact: 왼쪽 위 닉네임 아래
  e: { kind: 'v', left: 8 + 13 + 2, top: 8, len: 260 },                     // Magazine: 왼쪽 세로 닉네임 띠 옆
  f: { kind: 'h', top: PAD, left: PAD, right: PAD, align: 'center' },       // Poster: 위쪽 가운데
  g: { kind: 'h', top: PAD, right: PAD, align: 'right' },                   // Roster: 오른쪽 위
  h: { kind: 'v', left: 8 + 13 + 2, top: 8, len: 260 },                     // Sport Card: 왼쪽 세로 닉네임 띠 옆
  i: { kind: 'h', top: PAD - 6, right: PAD, align: 'right', size: 9 },      // F*CKING: 맨 위 오른쪽
};

interface Props {
  parts:       OunwanInfoPart[];
  layout:      LayoutType;
  tc:          string;
  fontFamily?: string;
}

// 조각들을 ' · '로 잇고, 헬스장 이름 앞에는 글자색과 같은 위치 아이콘을 붙인다 (Text 안에 넣어 줄 높이·말줄임이 그대로 동작)
function InfoContent({ parts, size, tc }: { parts: OunwanInfoPart[]; size: number; tc: string }) {
  return (
    <>
      {parts.map((p, i) => (
        <React.Fragment key={i}>
          {i > 0 ? ' · ' : ''}
          {p.icon && <Ionicons name={p.icon} size={size} color={tc} />}
          {p.icon ? ' ' : ''}
          {p.text}
        </React.Fragment>
      ))}
    </>
  );
}

export default function OunwanInfoLine({ parts, layout, tc, fontFamily }: Props) {
  if (parts.length === 0) return null;
  const a = ANCHOR[layout] ?? ANCHOR.a;
  const fontWeight = Platform.OS === 'android' ? undefined : ('700' as const);

  if (a.kind === 'v') {
    const thick = 12;
    return (
      <View pointerEvents="none" style={{ position: 'absolute', left: a.left, top: a.top, width: thick, height: a.len, overflow: 'hidden', zIndex: 4 }}>
        <View style={{
          position: 'absolute', width: a.len, height: thick,
          left: (thick - a.len) / 2, top: (a.len - thick) / 2,
          transform: [{ rotate: '90deg' }], justifyContent: 'center',
        }}>
          <Text numberOfLines={1} style={{ fontSize: 9, color: tc, opacity: 0.85, fontWeight, fontFamily }}>
            <InfoContent parts={parts} size={9} tc={tc} />
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute', top: a.top, left: a.left, right: a.right, zIndex: 4,
        alignItems: a.align === 'left' ? 'flex-start' : a.align === 'right' ? 'flex-end' : 'center',
      }}
    >
      <Text numberOfLines={1} style={{ fontSize: a.size ?? 10, color: tc, opacity: 0.85, fontWeight, fontFamily, textAlign: a.align }}>
        <InfoContent parts={parts} size={a.size ?? 10} tc={tc} />
      </Text>
    </View>
  );
}
