// 2026-12-02: 당겨서 새로고침 공통 훅
//
// 화면의 조회 effect 의존성에 refreshKey를 넣어 두면, 당겼을 때 refreshKey가 바뀌어
// 조회가 다시 돈다. 조회가 끝나면 endRefresh()로 스피너를 끈다.
// invalidate에는 화면이 쓰는 TTL 캐시를 비우는 함수를 넘긴다(캐시를 거치지 않고 최신 데이터를 받도록).
// 조회가 응답 없이 걸려도 스피너가 남지 않도록 10초 뒤에는 자동으로 끈다.

import { useCallback, useEffect, useRef, useState } from 'react';

const MAX_SPIN_MS = 10_000;

export function usePullToRefresh(invalidate?: () => void) {
  const [refreshing, setRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const invalidateRef = useRef(invalidate);
  invalidateRef.current = invalidate;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const endRefresh = useCallback(() => {
    if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
    setRefreshing(false);
  }, []);

  const onRefresh = useCallback(() => {
    invalidateRef.current?.();
    setRefreshing(true);
    setRefreshKey(k => k + 1);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => { timerRef.current = null; setRefreshing(false); }, MAX_SPIN_MS);
  }, []);

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  return { refreshing, refreshKey, onRefresh, endRefresh };
}
