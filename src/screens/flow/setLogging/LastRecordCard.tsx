// 2026-12-02: 세트 기록 화면 맨 위 '지난 기록' 카드
//
//  - 가장 최근 기록: 날짜·헬스장·며칠 전 + 세트별 무게 × 횟수 + 그때 남긴 노트
//  - '지난번 그대로': 지난번 세트 전체를 한 번에 채운다(채운 뒤 다른 부분만 고치면 됨)
//  - '이전 기록 더보기': 최근 5회까지 펼쳐서 무게 흐름을 본다
//
// 2026-12-04: 입력 영역이 아래로 밀리지 않도록 세트 칩을 한 줄 가로 스크롤로 줄이고
//             노트는 한 줄로, 여백도 줄였다.

import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { C, R } from '../../../theme';
import { type PastRecord, fmtPastDate, fmtDaysAgo, fmtSet } from './machineHistory';

interface Props {
  history:    PastRecord[];
  onFillLast: (record: PastRecord) => void;
}

export default function LastRecordCard({ history, onFillLast }: Props) {
  const [expanded, setExpanded] = useState(false);
  if (history.length === 0) return null;
  const last  = history[0];
  const older = history.slice(1);

  return (
    <View style={st.card}>
      <View style={st.headRow}>
        <Ionicons name="time-outline" size={14} color={C.accent} />
        <Text style={st.headLabel}>지난 기록</Text>
        <Text style={st.headMeta} numberOfLines={1}>
          {fmtPastDate(last.date)} · {fmtDaysAgo(last.date)}{last.gymName ? ` · ${last.gymName}` : ''}
        </Text>
      </View>

      {last.sets.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={st.setWrap}
        >
          {last.sets.map((s, i) => (
            <View key={i} style={st.setChip}>
              <Text style={st.setNum}>{i + 1}</Text>
              <Text style={st.setTxt}>{fmtSet(s)}</Text>
            </View>
          ))}
        </ScrollView>
      )}

      {!!last.note && (
        <View style={st.noteRow}>
          <Ionicons name="document-text-outline" size={13} color={C.textSub} />
          <Text style={st.noteTxt} numberOfLines={1}>{last.note}</Text>
        </View>
      )}

      <View style={st.btnRow}>
        {last.sets.length > 0 && (
          <TouchableOpacity
            style={st.fillBtn}
            activeOpacity={0.8}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onFillLast(last); }}
          >
            <Ionicons name="return-down-forward-outline" size={14} color={C.accent} />
            <Text style={st.fillTxt}>지난번 그대로 입력</Text>
          </TouchableOpacity>
        )}
        {older.length > 0 && (
          <TouchableOpacity
            style={st.moreBtn}
            activeOpacity={0.8}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setExpanded(v => !v); }}
          >
            <Text style={st.moreTxt}>{expanded ? '접기' : `이전 기록 ${older.length}개 더보기`}</Text>
            <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={14} color={C.textSub} />
          </TouchableOpacity>
        )}
      </View>

      {expanded && older.map(r => (
        <View key={r.sessionId + r.date} style={st.olderRow}>
          <Text style={st.olderDate}>
            {fmtPastDate(r.date)}{r.gymName ? ` · ${r.gymName}` : ''}
          </Text>
          <Text style={st.olderSets}>{r.sets.map(fmtSet).join('  ·  ') || '세트 기록 없음'}</Text>
          {!!r.note && <Text style={st.olderNote}>📝 {r.note}</Text>}
        </View>
      ))}
    </View>
  );
}

const st = StyleSheet.create({
  card: {
    backgroundColor: C.surface, borderRadius: R.card,
    borderWidth: 1, borderColor: C.border,
    paddingHorizontal: 14, paddingVertical: 11, marginBottom: 10,
  },
  headRow:   { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  headLabel: { fontSize: 14, fontWeight: '800', color: C.text },
  headMeta:  { flex: 1, fontSize: 12, color: C.textSub, textAlign: 'right' },

  setWrap: { flexDirection: 'row', gap: 6 },
  setChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: C.surfaceHigh, borderRadius: R.pill,
    paddingHorizontal: 10, paddingVertical: 5,
  },
  setNum: { fontSize: 11, fontWeight: '800', color: C.textSub },
  setTxt: { fontSize: 13, fontWeight: '700', color: C.text, fontVariant: ['tabular-nums'] },

  noteRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: 8 },
  noteTxt: { flex: 1, fontSize: 13, color: C.textSub, lineHeight: 18 },

  btnRow:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, gap: 8 },
  fillBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    borderWidth: 1, borderColor: C.accent, backgroundColor: C.accentBg,
    borderRadius: R.pill, paddingHorizontal: 12, paddingVertical: 6,
  },
  fillTxt: { fontSize: 12, fontWeight: '800', color: C.accent },
  moreBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 6, marginLeft: 'auto' },
  moreTxt: { fontSize: 12, fontWeight: '600', color: C.textSub },

  olderRow:  { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.border, paddingTop: 10, marginTop: 10 },
  olderDate: { fontSize: 12, fontWeight: '700', color: C.textSub, marginBottom: 4 },
  olderSets: { fontSize: 13, color: C.text, lineHeight: 19 },
  olderNote: { fontSize: 12, color: C.textSub, marginTop: 4 },
});
