// 2026-12-22: 프로필 '운동 출석' 잔디 — react-native-chart-kit/v2 ContributionGraph
// 최근 17주. 운동한 날은 라임색(그날 기록 수가 많을수록 진하게), 칸을 누르면 날짜·기록 수 표시 + 가벼운 진동.
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { ContributionGraph } from 'react-native-chart-kit/v2';
import { C } from '../../theme';
import { GYMPICK_CHART_THEME } from './gympickChartTheme';
import { useMeasuredWidth } from './useMeasuredWidth';

const WEEKS = 17;
const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토'];
// 0회 → 빈 칸, 1회 → 연한 라임 … 3회 이상 → 진한 라임
const LEVELS = [C.accent + '55', C.accent + '99', C.accent];

type Row = { date: string; count: number };

// 라이브러리는 기간의 첫날(달 중간)에도 월 이름을 붙인다.
// 첫 달이 기간 안에 3주도 안 남으면 바로 다음 달 이름과 겹치므로('8월9월') 빼고 보여준다.
const MIN_DAYS_FOR_LABEL = 21;
function monthLabel(m: number, date: Date): string {
  if (date.getDate() !== 1) {
    const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    if (lastDay - date.getDate() + 1 < MIN_DAYS_FOR_LABEL) return '';
  }
  return `${m + 1}월`;
}

interface Props {
  /** 운동 기록 날짜 목록 (yyyy-mm-dd…, 같은 날이 여러 번 있으면 그만큼 진하게) */
  dates: string[];
  height?: number;
}

function AttendanceHeatmap({ dates, height = 132 }: Props) {
  const { width, onLayout } = useMeasuredWidth();
  const [picked, setPicked] = useState<{ date: Date; count: number } | null>(null);

  const rows = useMemo<Row[]>(() => {
    const map = new Map<string, number>();
    dates.forEach(d => { const k = d.slice(0, 10); map.set(k, (map.get(k) ?? 0) + 1); });
    return [...map.entries()].map(([date, count]) => ({ date, count }));
  }, [dates]);

  const daysThisRange = useMemo(() => {
    const from = new Date(); from.setDate(from.getDate() - WEEKS * 7 + 1);
    const key = from.toISOString().slice(0, 10);
    return rows.filter(r => r.date >= key).length;
  }, [rows]);

  return (
    <View onLayout={onLayout}>
      <View style={st.head}>
        <Text style={st.headText}>
          {picked
            ? `${picked.date.getMonth() + 1}월 ${picked.date.getDate()}일(${WEEKDAY[picked.date.getDay()]}) · ${picked.count > 0 ? `운동 ${picked.count}회` : '휴식'}`
            : `최근 ${WEEKS}주 동안 ${daysThisRange}일 운동했어요`}
        </Text>
      </View>
      {width > 0 ? (
        <ContributionGraph<Row>
          values={rows}
          accessor="count"
          endDate={new Date()}
          numDays={WEEKS * 7}
          width={width}
          height={height}
          weekStartsOn={1}
          showMonthLabels
          showWeekdayLabels={false}
          theme={GYMPICK_CHART_THEME}
          emptyColor={C.surfaceHigh}
          colorForValue={({ cell }) => {
            const v = typeof cell.value === 'number' ? cell.value : 0;
            return v <= 0 ? C.surfaceHigh : LEVELS[Math.min(v, LEVELS.length) - 1];
          }}
          getMonthLabel={monthLabel}
          activeCell={{ strokeColor: C.text, strokeWidth: 1.5 }}
          interaction={{
            mode: 'tap',
            onSelect: (e) => {
              Haptics.selectionAsync();
              setPicked({ date: e.date, count: e.value ?? 0 });
            },
          }}
          accessibilityLabel={`최근 ${WEEKS}주 운동 출석 잔디`}
        />
      ) : (
        <View style={{ height }} />
      )}
    </View>
  );
}

export default React.memo(AttendanceHeatmap);

const st = StyleSheet.create({
  head:     { marginBottom: 10 },
  headText: { fontSize: 13, fontWeight: '700', color: C.textSub, fontVariant: ['tabular-nums'] },
});
