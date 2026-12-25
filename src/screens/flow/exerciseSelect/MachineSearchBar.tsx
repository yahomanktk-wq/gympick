// 2026-12-02: 운동일지 작성 '머신 선택' 화면 상단 검색창
// 머신명·브랜드를 영어/한글로 찾는다 (예: "해머", "체스트프레스", "랫 풀다운").

import React from 'react';
import { View, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, R } from '../../../theme';

interface Props {
  value:    string;
  onChange: (v: string) => void;
  placeholder?: string;   // 2026-12-22
}

export default function MachineSearchBar({ value, onChange, placeholder }: Props) {
  return (
    <View style={st.wrap}>
      <Ionicons name="search" size={16} color={C.textSub} />
      <TextInput
        style={st.input}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder ?? "머신·브랜드 검색 (예: 체스트프레스, 해머)"}
        placeholderTextColor={C.textSub}
        returnKeyType="search"
        autoCorrect={false}
        autoCapitalize="none"
        clearButtonMode="never"
      />
      {value.length > 0 && (
        <TouchableOpacity onPress={() => onChange('')} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons name="close-circle" size={17} color={C.textSub} />
        </TouchableOpacity>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  wrap: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: C.surface, borderRadius: R.inner,
    borderWidth: 1, borderColor: C.border,
    paddingHorizontal: 12, height: 42, marginBottom: 12,
  },
  input: { flex: 1, color: C.text, fontSize: 14, paddingVertical: 0 },
});
