// 2026-12-25: 운동 사진 화면 — 사진 바로 아래 '스타일 / 표시할 정보' 탭
// 같은 자리에서 내용만 바꿔, 사진을 보면서 고칠 수 있게 한다.
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { C, R } from '../../../theme';

export type PhotoEditTab = 'style' | 'info';

const TABS: { key: PhotoEditTab; label: string }[] = [
  { key: 'style', label: '스타일' },
  { key: 'info',  label: '표시할 정보' },
];

export default function PhotoEditTabs({ value, onChange }: { value: PhotoEditTab; onChange: (t: PhotoEditTab) => void }) {
  return (
    <View style={st.wrap}>
      {TABS.map(t => {
        const on = t.key === value;
        return (
          <TouchableOpacity
            key={t.key}
            style={[st.tab, on && st.tabOn]}
            activeOpacity={0.8}
            hitSlop={{ top: 4, bottom: 4 }}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => { if (!on) { Haptics.selectionAsync(); onChange(t.key); } }}
          >
            <Text style={[st.txt, on && st.txtOn]}>{t.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const st = StyleSheet.create({
  wrap:  { flexDirection: 'row', gap: 4, padding: 4, marginBottom: 12, borderRadius: R.inner, backgroundColor: C.surface },
  tab:   { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 9, borderRadius: R.inner },
  tabOn: { backgroundColor: C.surfaceHigh },
  txt:   { fontSize: 13, fontWeight: '600', color: C.textSub },
  txtOn: { color: C.text, fontWeight: '800' },
});
