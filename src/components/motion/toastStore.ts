// 2026-12-15: 토스트 알림 상태 (아무 화면에서나 showToast로 띄움)
//
// RN의 Modal은 앱 최상단 위에 따로 그려져서, App에만 토스트를 두면 모달 뒤에 가려진다.
// 그래서 토스트를 그리는 곳(ToastHost)을 App과 모달 안에 각각 두고,
// 가장 나중에 화면에 올라온 Host 하나만 토스트를 보여준다.

import { Alert } from 'react-native';

export type ToastKind = 'success' | 'info' | 'error';
export interface ToastItem { id: number; message: string; kind: ToastKind }

type Listener = (t: ToastItem | null) => void;

// 2026-12-15: 개발 중 코드가 새로고침(Fast Refresh)되면 이 파일이 다시 실행되면서
// 등록된 Host 목록이 비어 토스트가 안 뜨는 문제 → 목록을 전역에 보관해 유지
const G = globalThis as unknown as { __gympickToast?: { hosts: { key: number; listener: Listener }[]; hostKey: number; toastId: number } };
if (!G.__gympickToast) G.__gympickToast = { hosts: [], hostKey: 1, toastId: 1 };
const store = G.__gympickToast;
const hosts = store.hosts;

export function registerToastHost(listener: Listener): () => void {
  const key = store.hostKey++;
  hosts.push({ key, listener });
  return () => {
    const i = hosts.findIndex(h => h.key === key);
    if (i >= 0) hosts.splice(i, 1);
  };
}

/** 짧은 안내. 확인 버튼이 필요 없는 알림만 (선택이 필요한 건 Alert 그대로) */
export function showToast(message: string, kind: ToastKind = 'success') {
  const top = hosts[hosts.length - 1];
  if (!top) { Alert.alert(message); return; }   // 띄울 곳이 없으면 알림창으로라도
  top.listener({ id: store.toastId++, message, kind });
}
