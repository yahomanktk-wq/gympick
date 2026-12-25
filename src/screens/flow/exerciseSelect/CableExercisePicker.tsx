// 2026-12-22: 케이블 머신 카드를 누르면 뜨는 '케이블 동작 선택' 화면
// 2026-12-23: 스미스 머신도 같은 화면을 쓴다 (kind로 제목·문구만 바뀜)
//
//  - 처음엔 운동일지에서 고른 부위의 케이블 동작만 보여준다
//  - 고른 부위로 할 수 있는 케이블 동작이 없으면 안내하고 전체를 보여준다
//  - 부위 칩은 여러 개 켤 수 있고, 처음엔 운동일지에서 고른 부위가 켜져 있다 (전체 = 아무 부위도 안 켬)
//    2026-12-25: '내 부위' 칩 삭제, 고른 부위 칩은 '전체' 바로 뒤에 둬서 켜진 게 바로 보이게
//  - 동작 카드를 누르면 그 동작(프리웨이트)으로 바로 세트 기록 시작
import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView, SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { C, R } from '../../../theme';
import type { Machine } from '../../../data/types';
import ExerciseGridCard from './ExerciseGridCard';
import { cardRows, splitTried, sortByUsage, searchMachines } from './exerciseRows';
import MachineSearchBar from './MachineSearchBar';
import type { MachineUsage } from '../../../lib/db/gymMachineUsage';
import { CABLE_PART_ORDER, PART_LABEL } from './cableExercises';
import { STATION_COPY, type StationKind } from './stationExercises';

interface Props {
  visible:          boolean;
  kind:             StationKind;
  station:          Machine | null;       // 누른 케이블 머신
  exercises:        Machine[];            // 케이블 동작 전체
  selectedMuscles:  Set<string>;
  triedIds:         string[];
  completedIds:     Set<string>;
  cardWidth:        number;
  /** 이 헬스장 머신·동작별 이용 집계 (해본 동작 다음 정렬 기준) */
  usage?:           Record<string, MachineUsage>;
  onPick:           (exerciseId: string) => void;
  /** 동작을 고르지 않고 케이블 머신 자체로 기록 */
  onPickStation:    (stationId: string) => void;
  onClose:          () => void;
}

export default function CableExercisePicker({
  visible, kind, station, exercises, selectedMuscles, triedIds, completedIds, cardWidth, usage, onPick, onPickStation, onClose,
}: Props) {
  const copy = STATION_COPY[kind];
  const [query, setQuery] = useState('');
  const searching = query.trim().length > 0;
  // 켜진 부위 칩 (빈 Set = 전체)
  const [filter, setFilter] = useState<Set<string>>(new Set());

  const { parts, mine } = useMemo(() => {
    const present = new Set<string>(exercises.map(e => e.targetMuscle));
    const ordered = CABLE_PART_ORDER.filter(p => present.has(p)) as string[];
    const rest = [...present].filter(p => !ordered.includes(p)).sort();
    // 운동일지의 'Hip (Glutes)'는 동작 쪽에선 'Glutes'
    const picked = new Set([...selectedMuscles].map(m => (m === 'Hip (Glutes)' ? 'Glutes' : m)));
    // LEGS를 고르면 GLUTES도 함께 켠다 (머신 선택 화면과 같은 규칙)
    if (picked.has('Leg')) picked.add('Glutes');
    const all = [...ordered, ...rest];
    const mineParts = all.filter(p => picked.has(p));
    return { parts: [...mineParts, ...all.filter(p => !picked.has(p))], mine: mineParts };
  }, [exercises, selectedMuscles]);
  const hasMine = mine.length > 0;
  const mineKey = mine.join('|');

  // 열릴 때마다 운동일지에서 고른 부위가 켜진 상태로 (해당 동작이 없으면 전체)
  useEffect(() => {
    if (!visible) return;
    setFilter(new Set(mineKey ? mineKey.split('|') : []));
    setQuery('');
  }, [visible, mineKey]);

  function togglePart(part: string) {
    setFilter(prev => {
      const next = new Set(prev);
      if (!next.delete(part)) next.add(part);
      return next;
    });
  }

  const list = useMemo(() => {
    // 검색 중엔 부위 칩과 상관없이 전체 케이블 동작에서 찾는다 (한글 가능: 케이블컬, 푸시다운, 삼두…)
    const base = searching
      ? searchMachines(exercises, query)
      : filter.size === 0 ? exercises : exercises.filter(e => filter.has(e.targetMuscle));
    // 정렬: 내가 이 헬스장에서 해본 동작(최근순) → 이 헬스장에서 많이 기록된 순
    const { tried, others } = splitTried(base, triedIds);
    return [...tried, ...sortByUsage(others, usage ?? {})];
  }, [searching, query, filter, exercises, triedIds, usage]);

  const rows = useMemo(() => cardRows('cable', list), [list]);
  const selectedLabel = [...selectedMuscles].map(m => PART_LABEL[m] ?? m.toUpperCase()).join(', ');

  const chips: { key: string | null; label: string }[] = [
    { key: null, label: '전체' },
    ...parts.map(p => ({ key: p, label: PART_LABEL[p] ?? p.toUpperCase() })),
  ];

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      {/* Modal은 따로 그려지는 화면이라 안쪽에 Provider가 있어야 상단 여백(상태바)이 잡힌다 */}
      <SafeAreaProvider>
      <SafeAreaView style={st.safe} edges={['top', 'bottom']}>
        <View style={st.header}>
          <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} style={st.headerBtn}>
            <Ionicons name="chevron-back" size={24} color={C.text} />
          </TouchableOpacity>
          <View style={st.headerMid}>
            <Text style={st.title}>{copy.title}</Text>
            {station && (
              <Text style={st.sub} numberOfLines={1}>
                {(station.displayName || station.name)} ({station.brand})
              </Text>
            )}
          </View>
          <View style={st.headerBtn} />
        </View>

        <View style={st.searchWrap}>
          <MachineSearchBar value={query} onChange={setQuery} placeholder={copy.placeholder} />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={st.chipScroll} contentContainerStyle={st.chipRow}>
          {chips.map(c => {
            const on = c.key === null ? filter.size === 0 : filter.has(c.key);
            return (
              <TouchableOpacity
                key={c.key ?? 'all'}
                style={[st.chip, on && st.chipOn]}
                hitSlop={{ top: 6, bottom: 6 }}
                onPress={() => { Haptics.selectionAsync(); if (c.key === null) setFilter(new Set()); else togglePart(c.key); }}
              >
                <Text style={[st.chipTxt, on && st.chipTxtOn]}>{c.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {station && (
          <TouchableOpacity
            style={st.directBtn}
            activeOpacity={0.8}
            onPress={() => onPickStation(station.id)}
          >
            <Ionicons name="create-outline" size={15} color={C.textSub} />
            <Text style={st.directTxt}>동작 없이 이 머신으로 바로 기록</Text>
            <Ionicons name="chevron-forward" size={14} color={C.textSub} />
          </TouchableOpacity>
        )}

        {!searching && !hasMine && selectedMuscles.size > 0 && (
          <View style={st.notice}>
            <Ionicons name="information-circle-outline" size={16} color={C.textSub} />
            <Text style={st.noticeTxt}>
              {selectedLabel}로 할 수 있는 {copy.noun}이 아직 없어요. 전체 동작을 보여드릴게요.
            </Text>
          </View>
        )}

        <FlatList
          data={rows}
          style={st.flatList}
          keyExtractor={r => r.key}
          contentContainerStyle={st.list}
          initialNumToRender={6}
          windowSize={7}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          ListEmptyComponent={<Text style={st.empty}>{searching ? '검색 결과가 없어요.' : `${copy.noun}이 없어요.`}</Text>}
          renderItem={({ item }) => item.kind === 'cards' ? (
            <View style={st.cardRow}>
              {item.items.map(m => (
                <ExerciseGridCard
                  key={m.id}
                  machine={m}
                  width={cardWidth}
                  completed={completedIds.has(m.id)}
                  onPress={onPick}
                />
              ))}
            </View>
          ) : null}
        />
      </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}

const st = StyleSheet.create({
  safe:      { flex: 1, backgroundColor: C.bg },
  header:    { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10 },
  headerBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerMid: { flex: 1, alignItems: 'center' },
  title:     { fontSize: 17, fontWeight: '800', color: C.text },
  sub:       { fontSize: 12, fontWeight: '600', color: C.textSub, marginTop: 2 },
  searchWrap: { paddingHorizontal: 16, marginTop: 2, marginBottom: -12 },
  directBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start',
    marginHorizontal: 16, marginTop: 2, marginBottom: 4, paddingVertical: 8,
  },
  directTxt: { fontSize: 13, fontWeight: '700', color: C.textSub },
  // flexShrink 0: 아래 목록이 길어도 칩 줄 높이가 눌려 글자가 잘리지 않게
  chipScroll: { flexGrow: 0, flexShrink: 0 },
  chipRow:   { paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: R.pill,
    backgroundColor: C.surfaceHigh, borderWidth: 1, borderColor: C.border,
  },
  chipOn:    { backgroundColor: C.accent, borderColor: C.accent },
  chipTxt:   { fontSize: 13, fontWeight: '700', color: C.textSub },
  chipTxtOn: { color: C.bg },
  notice: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 6,
    marginHorizontal: 16, marginTop: 4, marginBottom: 4, padding: 12,
    borderRadius: R.inner, backgroundColor: C.surface,
  },
  noticeTxt: { flex: 1, fontSize: 13, lineHeight: 19, color: C.textSub },
  flatList:  { flex: 1 },
  list:      { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 32 },
  cardRow:   { flexDirection: 'row', gap: 8, marginBottom: 8 },   // 머신 선택 화면과 같은 간격
  empty:     { textAlign: 'center', color: C.textSub, marginTop: 40 },
});
