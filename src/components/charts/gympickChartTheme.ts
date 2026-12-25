// 2026-12-22: react-native-chart-kit/v2 차트 공통 테마 — 짐픽 다크 배경 + 라임 포인트
import type { CartesianChartTheme } from 'react-native-chart-kit/v2';
import { C } from '../../theme';

export const GYMPICK_CHART_THEME: CartesianChartTheme = {
  background:     'transparent',   // 카드(C.surface) 위에 그대로 얹힘
  plotBackground: 'transparent',
  grid:           C.border,
  axis:           C.border,
  text:           C.text,
  mutedText:      C.textSub,
  series:         [C.accent, '#5ba4ff', '#a78bfa', '#fb923c', '#ffd166', '#06d6a0'],
  typography:     { axisLabelSize: 11, legendLabelSize: 12 },
  tooltip: {
    background:    C.surfaceHigh,
    border:        C.border,
    text:          C.text,
    mutedText:     C.textSub,
    shadowOpacity: 0,
    borderRadius:  10,
    fontSize:      13,
    labelFontSize: 11,
  },
};
