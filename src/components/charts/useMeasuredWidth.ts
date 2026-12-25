// 차트는 픽셀 폭이 필요해서, 감싼 View의 실제 폭을 잰다
import { useCallback, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';

export function useMeasuredWidth() {
  const [width, setWidth] = useState(0);
  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const w = Math.floor(e.nativeEvent.layout.width);
    setWidth(prev => (prev === w ? prev : w));
  }, []);
  return { width, onLayout };
}
