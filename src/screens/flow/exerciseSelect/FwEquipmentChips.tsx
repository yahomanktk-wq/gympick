// 2026-12-22: '프리웨이트 보기' 도구 필터 칩 — 전체 / 바벨 / 덤벨 / 케이블 / 기타
import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import * as Haptics from 'expo-haptics';
import { C, R } from '../../../theme';

const LABEL: Record<string, string> = { barbell: '바벨', dumbbell: '덤벨', cable: '케이블', lever: '레버', other: '기타' };
const ORDER = ['barbell', 'dumbbell', 'cable', 'lever', 'other'];

interface Props {
  /** 지금 목록에 있는 도구들 (없는 도구 칩은 숨김) */
  present: Set<string>;
  value:   string | null;          // null = 전체
  onChange: (v: string | null) => void;
}

export default function FwEquipmentChips({ present, value, onChange }: Props) {
  const items = ORDER.filter(k => present.has(k));
  if (items.length <= 1) return null;
  const chip = (key: string | null, label: string) => {
    const on = value === key;
    return (
      <TouchableOpacity
        key={key ?? 'all'}
        style={[st.chip, on && st.chipOn]}
        hitSlop={{ top: 6, bottom: 6 }}
        activeOpacity={0.8}
        onPress={() => { Haptics.selectionAsync(); onChange(key); }}
      >
        <Text style={[st.txt, on && st.txtOn]}>{label}</Text>
      </TouchableOpacity>
    );
  };
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={st.scroll} contentContainerStyle={st.row}>
      {chip(null, '모든 도구')}
      {items.map(k => chip(k, LABEL[k] ?? k))}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  scroll: { flexGrow: 0, marginBottom: 10 },
  row:    { gap: 8 },
  chip: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: R.pill,
    borderWidth: 1, borderColor: C.border, backgroundColor: 'transparent',
  },
  chipOn: { borderColor: C.accent, backgroundColor: C.accentBg },
  txt:    { fontSize: 12, fontWeight: '700', color: C.textSub },
  txtOn:  { color: C.accent },
});
