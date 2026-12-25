// 2026-12-22: 운동 분석 '주간 볼륨 추이' — react-native-chart-kit/v2 BarChart
// 막대를 누르면 그 주 볼륨이 말풍선으로 보이고 가볍게 진동한다.
import React, { useMemo } from 'react';
import { View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { BarChart } from 'react-native-chart-kit/v2';
import { C } from '../../theme';
import { GYMPICK_CHART_THEME } from './gympickChartTheme';
import { useMeasuredWidth } from './useMeasuredWidth';
import ChartEmpty from './ChartEmpty';

type Row = { week: string; tons: number };

interface Props {
  data: { weekLabel: string; volume: number }[];   // volume: kg
  height?: number;
  emptyMessage?: string;
}

const fmtTons = (v: number) => (v >= 10 ? v.toFixed(0) : v.toFixed(1)) + 't';

function WeeklyVolumeBar({ data, height = 170, emptyMessage = '운동 기록이 없어요.' }: Props) {
  const { width, onLayout } = useMeasuredWidth();
  const rows = useMemo<Row[]>(
    () => data.map(d => ({ week: d.weekLabel, tons: Math.round(d.volume / 100) / 10 })),
    [data],
  );
  const empty = rows.length === 0 || rows.every(r => r.tons === 0);

  return (
    <View onLayout={onLayout}>
      {empty ? (
        <ChartEmpty message={emptyMessage} height={height} />
      ) : width > 0 ? (
        <BarChart<Row>
          data={rows}
          xKey="week"
          series={[{ yKey: 'tons', label: '볼륨', color: C.accent }]}
          width={width}
          height={height}
          theme={GYMPICK_CHART_THEME}
          barRadius={6}
          barWidthRatio={0.55}
          yTickCount={4}
          showHorizontalGridLines
          formatYLabel={fmtTons}
          tooltip={{ textColor: C.text, backgroundColor: C.surfaceHigh, borderColor: C.border }}
          interaction={{ mode: 'tap', onSelect: () => Haptics.selectionAsync() }}
          accessibilityLabel="주간 볼륨 막대 그래프"
        />
      ) : (
        <View style={{ height }} />
      )}
    </View>
  );
}

export default React.memo(WeeklyVolumeBar);
