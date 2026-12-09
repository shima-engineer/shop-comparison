import { useSyncExternalStore } from "react";

// 作成完了の目印（投票IDのみ。秘密でない）。作成したタブだけで完了画面を表示するため sessionStorage に置く（画面設計 SC-03・architecture.md 9章）
const STORAGE_KEY = "created-poll";

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// 保存領域が使えない環境でも、作成から完了画面への移動（画面の再読み込みなし）では表示できるようメモリにも持つ
let memoryPollId: string | null = null;

function readPollId(): string | null {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY);
  } catch {
    return memoryPollId;
  }
}

function notify() {
  for (const listener of listeners) listener();
}

export function markPollCreated(pollId: string) {
  memoryPollId = pollId;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, pollId);
  } catch {
    // 保存できない環境では再読み込み後に完了画面を維持できないが、移動直後は表示できる
  }
  notify();
}

// 「管理ページへ進む」で目印を消し、以降は同じURLを開いても投票画面にする（画面設計 SC-03）
export function clearCreatedPollMarker() {
  memoryPollId = null;
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // メモリ上の目印を消すだけでよい
  }
  notify();
}

// 初回描画の後に目印を読み、このタブで作成した投票ページかを返す
export function useIsCreatedPoll(
  pollId: string,
): { isLoaded: false } | { isLoaded: true; isCreated: boolean } {
  const createdPollId = useSyncExternalStore(
    subscribe,
    readPollId,
    () => undefined,
  );
  if (createdPollId === undefined) return { isLoaded: false };
  return { isLoaded: true, isCreated: createdPollId === pollId };
}
