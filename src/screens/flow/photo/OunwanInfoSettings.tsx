// 2026-12-22: 인증샷 화면 '표시할 정보' — 연속운동 / 운동한곳 / 키&체중 켜고 끄기
// 2026-12-25: '표시할 정보' 탭 안의 스위치 목록으로 변경, 레이아웃에 원래 있던 데이터도 켜고 끌 수 있게
//  - 목록 높이를 고정하고 안에서 스크롤해, 켜고 끄는 동안 위쪽 사진이 밀려 올라가지 않게 한다
import React from 'react';
import { ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { C, R } from '../../../theme';
import type { LayoutType } from '../PostWorkoutLogModal';
import type { OunwanInfoPrefs } from '../../../lib/ounwanInfo';
import { isFieldInLayout, type OverlayField } from '../../../lib/overlayFields';

const ROW_H = 46;

interface Props {
  prefs:        OunwanInfoPrefs;
  layout:       LayoutType;
  streak:       number;
  gymName:      string;
  weightText:   string;
  heightText:   string;
  onPrefs:      (p: OunwanInfoPrefs) => void;
  onWeightText: (t: string) => void;
  onHeightText: (t: string) => void;
}

function Row({ label, hint, on, disabled, onToggle, children }: {
  label: string; hint?: string; on: boolean; disabled?: boolean; onToggle: () => void; children?: React.ReactNode;
}) {
  return (
    <View style={st.row}>
      <Text style={[st.label, disabled && st.labelOff]}>{label}</Text>
      <View style={st.mid}>
        {children ?? (!!hint && <Text style={st.hint} numberOfLines={1}>{hint}</Text>)}
      </View>
      <Switch
        value={on && !disabled}
        disabled={disabled}
        onValueChange={onToggle}
        accessibilityLabel={label}
        trackColor={{ false: C.border, true: C.accent }}
        thumbColor="#ffffff"
        ios_backgroundColor={C.border}
        style={[st.switch, disabled && st.switchOff]}
      />
    </View>
  );
}

function BodyInput({ value, onChange, unit, placeholder }: { value: string; onChange: (t: string) => void; unit: string; placeholder: string }) {
  return (
    <View style={st.inputBox}>
      <TextInput
        style={st.input}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={C.textSub}
        keyboardType="decimal-pad"
        maxLength={5}
      />
      <Text style={st.unit}>{unit}</Text>
    </View>
  );
}

export default function OunwanInfoSettings({
  prefs, layout, streak, gymName, weightText, heightText, onPrefs, onWeightText, onHeightText,
}: Props) {
  const toggle = (k: 'streak' | 'gym' | 'body') => {
    Haptics.selectionAsync();
    onPrefs({ ...prefs, [k]: !prefs[k] });
  };
  const toggleField = (f: OverlayField) => {
    Haptics.selectionAsync();
    onPrefs({ ...prefs, hidden: prefs.hidden.includes(f) ? prefs.hidden.filter(x => x !== f) : [...prefs.hidden, f] });
  };

  // 레이아웃에 원래 있는 항목 (켜짐이 기본)
  const fieldRow = (key: OverlayField, label: string) => {
    const missing = !isFieldInLayout(key, layout);
    return (
      <Row
        label={label}
        hint={missing ? '이 레이아웃에는 없어요' : undefined}
        on={!prefs.hidden.includes(key)}
        disabled={missing}
        onToggle={() => toggleField(key)}
      />
    );
  };

  // 순서: 누가 → 언제 → 어디서 → 무엇을 → 그 밖의 기록 (2026-12-25 확정)
  return (
    <View style={st.wrap}>
      <ScrollView style={st.list} nestedScrollEnabled persistentScrollbar indicatorStyle="white" keyboardShouldPersistTaps="handled">
        {fieldRow('nickname', '닉네임')}
        {fieldRow('datetime', '운동일시')}
        <Row label="운동한곳" hint={gymName} on={prefs.gym} onToggle={() => toggle('gym')} />
        {fieldRow('muscle', '타겟부위')}
        {fieldRow('machines', '수행루틴')}
        <Row label="연속운동" hint={streak >= 2 ? `${streak}일` : '이틀 연속부터 표시돼요'} on={prefs.streak} onToggle={() => toggle('streak')} />
        <Row label="키&체중" on={prefs.body} onToggle={() => toggle('body')}>
          {prefs.body ? (
            <View style={st.bodyRow}>
              <BodyInput value={heightText} onChange={onHeightText} unit="cm" placeholder="키" />
              <BodyInput value={weightText} onChange={onWeightText} unit="kg" placeholder="체중" />
            </View>
          ) : undefined}
        </Row>
      </ScrollView>
      {prefs.body && <Text style={st.note}>입력한 키·체중은 이 운동일지에 함께 저장돼요. 비워 두면 표시되지 않아요.</Text>}
    </View>
  );
}

const st = StyleSheet.create({
  wrap:      { marginBottom: 16 },
  // 4줄 반 — 아래 줄이 살짝 걸쳐 보여 더 있다는 걸 알 수 있게
  list:      { height: ROW_H * 4.5, borderRadius: R.inner, backgroundColor: C.surface, paddingHorizontal: 12 },
  row:       { height: ROW_H, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: C.border },
  label:     { fontSize: 14, fontWeight: '700', color: C.text },
  labelOff:  { color: C.textSub },
  mid:       { flex: 1, alignItems: 'flex-end' },
  hint:      { fontSize: 12, color: C.textSub, fontVariant: ['tabular-nums'] },
  // RN의 iOS Switch는 기본이 alignSelf 'flex-start'라 줄 위쪽에 붙는다 → 세로 가운데로
  switch:    { alignSelf: 'center' },
  switchOff: { opacity: 0.4 },
  bodyRow:   { flexDirection: 'row', gap: 6 },
  inputBox: {
    flexDirection: 'row', alignItems: 'center', height: 34, width: 70, paddingHorizontal: 8,
    borderRadius: R.inner, backgroundColor: C.surfaceHigh, borderWidth: 1, borderColor: C.border,
  },
  input:     { flex: 1, minWidth: 0, color: C.text, fontSize: 13, fontWeight: '700', paddingVertical: 0, paddingHorizontal: 0, fontVariant: ['tabular-nums'] },
  unit:      { fontSize: 11, fontWeight: '700', color: C.textSub },
  note:      { fontSize: 11, color: C.textSub, marginTop: 6, lineHeight: 16 },
});
