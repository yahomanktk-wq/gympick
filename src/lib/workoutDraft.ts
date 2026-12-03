// 2026-12-02: 운동일지 작성 중 임시저장
//
// 운동일지는 마지막(사진) 단계에서 한 번에 DB에 저장되기 때문에, 그 전에 모달을
// 닫거나 앱이 종료되면 입력한 세트가 모두 사라졌다. 작성 중인 상태를 AsyncStorage에
// 유저별로 보관해 두었다가, 다음에 기록하기를 열 때 "이어서 작성"할 수 있게 한다.
//  - 저장된 지 DRAFT_MAX_AGE_MS(12시간)가 지난 임시저장은 버린다
//  - 사진(로컬 파일)은 보관하지 않는다 — 이어서 작성하면 머신 선택 단계부터 다시 진행

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
import type { GymWithMachines } from '../data';

const KEY_PREFIX = 'workout-draft-v1:';
export const DRAFT_MAX_AGE_MS = 12 * 60 * 60 * 1000;

export interface WorkoutDraftSet { weight: number; reps: number; }

export interface WorkoutDraft {
  savedAt:             number;
  step:                string;
  gym:                 GymWithMachines;
  selectedMuscles:     string[];
  loggedIds:           string[];
  logs:                Record<string, WorkoutDraftSet[]>;
  notes:               Record<string, string>;
  currentExerciseId:   string | null;
  preloadedIdsOrdered: string[];
  routineMachineIds:   string[];
  routineReadOnly:     boolean;
  routineExtraInfo?:   Record<string, { name: string; brand: string; targetMuscle: string }>;
}

function keyFor(userId: string) {
  return `${KEY_PREFIX}${userId}`;
}

export async function saveWorkoutDraft(userId: string, draft: Omit<WorkoutDraft, 'savedAt'>): Promise<void> {
  try {
    await AsyncStorage.setItem(keyFor(userId), JSON.stringify({ ...draft, savedAt: Date.now() }));
  } catch (err) {
    if (__DEV__) console.warn('[workoutDraft] save failed:', err);
  }
}

export async function loadWorkoutDraft(userId: string): Promise<WorkoutDraft | null> {
  try {
    const raw = await AsyncStorage.getItem(keyFor(userId));
    if (!raw) return null;
    const draft = JSON.parse(raw) as WorkoutDraft;
    if (!draft?.gym || !draft.savedAt || Date.now() - draft.savedAt > DRAFT_MAX_AGE_MS) {
      await clearWorkoutDraft(userId);
      return null;
    }
    return draft;
  } catch {
    return null;
  }
}

export async function clearWorkoutDraft(userId: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(keyFor(userId));
  } catch {
    // 무시 — 다음 저장/만료 시 정리된다
  }
}

/** 임시저장에 기록된 머신 수 (안내 문구용, 같은 머신을 여러 슬롯에 기록해도 슬롯 단위로 센다) */
export function draftMachineCount(draft: WorkoutDraft): number {
  const keys = new Set(draft.loggedIds);
  if (draft.currentExerciseId) keys.add(draft.currentExerciseId);
  return keys.size;
}

/** "이어서 작성할까요?" 확인 */
export function askResumeDraft(draft: WorkoutDraft, onResume: () => void, onDiscard: () => void) {
  const count = draftMachineCount(draft);
  Alert.alert(
    '작성 중인 운동 기록이 있어요',
    `${draft.gym.name}에서 머신 ${count}개를 기록하던 중이에요.\n이어서 작성할까요?`,
    [
      { text: '새로 작성', style: 'destructive', onPress: onDiscard },
      { text: '이어서 작성', onPress: onResume },
    ],
    { cancelable: false },
  );
}

/** 작성 중에 닫기(X)를 눌렀을 때 확인 */
export function askCloseWithProgress(onKeep: () => void, onDiscard: () => void) {
  Alert.alert(
    '운동 기록을 그만할까요?',
    '지금까지 입력한 기록은 임시저장되어, 다음에 기록하기를 열면 이어서 작성할 수 있어요.',
    [
      { text: '계속 작성', style: 'cancel' },
      { text: '기록 삭제', style: 'destructive', onPress: onDiscard },
      { text: '나가기', onPress: onKeep },
    ],
  );
}
