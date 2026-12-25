// 2026-12-22: 운동 분석 '부위별 운동 비중' — react-native-chart-kit/v2 DonutChart
// 가운데에 총 횟수(선택하면 그 부위 비율), 조각을 누르면 가볍게 진동한다.
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { DonutChart } from 'react-native-chart-kit/v2';
import { C } from '../../theme';
import { GYMPICK_CHART_THEME } from './gympickChartTheme';
import { useMeasuredWidth } from './useMeasuredWidth';
import ChartEmpty from './ChartEmpty';

// 부위 색 (기존 운동 분석 화면과 같은 색)
const MUSCLE_COLOR: Record<string, string> = {
  Chest: '#5ba4ff', Back: '#a78bfa', Leg: '#fb923c', Legs: '#fb923c', Shoulder: '#ffd166',
  Arms: '#06d6a0', Core: '#2ec4b6', 'Full Body': '#a8dadc', 'Hip (Glutes)': '#ff9ecd', Glutes: '#ff9ecd',
};

// 부위 이름은 영어 대문자로 (프로젝트 고유명사 규칙)
const MUSCLE_LABEL: Record<string, string> = {
  Chest: 'CHEST', Back: 'BACK', Leg: 'LEGS', Legs: 'LEGS', Shoulder: 'SHOULDERS', Arms: 'ARMS',
  Glutes: 'GLUTES', 'Hip (Glutes)': 'GLUTES', Core: 'CORE', 'Full Body': 'FULL BODY',
};

type Row = { part: string; count: number; color: string };

interface Props {
  data: { muscle: string; count: number }[];
  height?: number;
  emptyMessage?: string;
}

function MuscleDonut({ data, height = 230, emptyMessage = '운동 기록이 없어요.' }: Props) {
  const { width, onLayout } = useMeasuredWidth();
  const rows = useMemo<Row[]>(
    () => data
      .filter(d => d.count > 0)
      .map(d => ({
        part:  MUSCLE_LABEL[d.muscle] ?? d.muscle.toUpperCase(),
        count: d.count,
        color: MUSCLE_COLOR[d.muscle] ?? C.textSub,
      })),
    [data],
  );

  return (
    <View onLayout={onLayout}>
      {rows.length === 0 ? (
        <ChartEmpty message={emptyMessage} height={height} />
      ) : width > 0 ? (
        <DonutChart<Row>
          data={rows}
          valueKey="count"
          labelKey="part"
          colorKey="color"
          width={width}
          height={height}
          theme={GYMPICK_CHART_THEME}
          innerRadiusRatio={0.62}
          sliceSeparator={{ visible: true, color: C.surface, width: 2 }}
          legend
          formatValue={v => `${v}회`}
          interaction={{ mode: 'tap', onSelect: () => Haptics.selectionAsync() }}
          activeSlice={{ inactiveOpacity: 0.35, activeScale: 1.04 }}
          centerLabel={({ total, selectedArc }) => (
            <View style={st.center}>
              <Text style={st.centerVal}>
                {selectedArc ? `${Math.round(((selectedArc.value ?? 0) / Math.max(total, 1)) * 100)}%` : total}
              </Text>
              <Text style={st.centerSub}>{selectedArc ? String(selectedArc.label) : '총 횟수'}</Text>
            </View>
          )}
          accessibilityLabel="부위별 운동 비중 도넛 그래프"
        />
      ) : (
        <View style={{ height }} />
      )}
    </View>
  );
}

export default React.memo(MuscleDonut);

const st = StyleSheet.create({
  center:    { alignItems: 'center' },
  centerVal: { fontSize: 22, fontWeight: '800', color: C.text, fontVariant: ['tabular-nums'] },
  centerSub: { fontSize: 11, fontWeight: '700', color: C.textSub, marginTop: 2, letterSpacing: 0.5 },
});
