// 2026-12-02: 운동일지 작성 '머신 선택' 화면의 카드 한 장
//
// MachineCard는 구조를 바꾸지 않고 그대로 그리고, 위에 배지만 얹는다.
//  - 루틴 순서 번호(왼쪽 위), 완료(오른쪽 위) — 기존과 동일
// 카드를 한 번 누르면 바로 세트 입력으로 넘어간다(onPress).

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, R } from '../../../theme';
import MachineCard from '../../../components/MachineCard';
import MachineCardBorder from '../../../components/MachineCardBorder';
import type { Machine } from '../../../data/types';

interface Props {
  machine:    Machine;
  width:      number;
  orderNum?:  number;
  completed?: boolean;
  onPress:    (id: string) => void;
}

function ExerciseGridCard({ machine, width, orderNum, completed, onPress }: Props) {
  return (
    <TouchableOpacity activeOpacity={0.85} onPress={() => onPress(machine.id)} style={{ position: 'relative' }}>
      <MachineCardBorder width={width}>
        <MachineCard machine={machine} variant="grid" width={width} />
      </MachineCardBorder>

      {orderNum != null && (
        <View style={st.orderOverlay}>
          <View style={st.orderBadge}>
            <Text style={st.orderText}>{orderNum}</Text>
          </View>
        </View>
      )}

      {completed && (
        <View style={st.completedOverlay}>
          <View style={st.completedBadge}>
            <Ionicons name="checkmark-circle" size={13} color={C.accent} />
            <Text style={st.completedTxt}>완료</Text>
          </View>
        </View>
      )}

    </TouchableOpacity>
  );
}

export default React.memo(ExerciseGridCard);

const st = StyleSheet.create({
  orderOverlay: { position: 'absolute', top: 8, left: 8 },
  orderBadge: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center',
  },
  orderText: { fontSize: 13, fontWeight: '900', color: C.bg },
  completedOverlay: { position: 'absolute', top: 8, right: 8 },
  completedBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: 'rgba(0,0,0,0.65)', borderRadius: R.pill,
    paddingHorizontal: 8, paddingVertical: 4,
  },
  completedTxt: { fontSize: 11, fontWeight: '700', color: C.accent },
});
