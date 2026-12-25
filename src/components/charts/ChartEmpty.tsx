import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { C, T } from '../../theme';

export default function ChartEmpty({ message, height }: { message: string; height: number }) {
  return (
    <View style={[st.box, { height }]}>
      <Text style={st.text}>{message}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  box:  { alignItems: 'center', justifyContent: 'center' },
  text: { ...T.label, color: C.textSub, textAlign: 'center', lineHeight: 20 },
});
