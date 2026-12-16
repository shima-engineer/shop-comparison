import { useCallback, useMemo, useSyncExternalStore } from "react";
import { voteDraftSchema, type VoteDraft } from "../schema";

// 投票ページごとに分けて保存する（architecture.md 9章）
function storageKey(pollId: string): string {
  return `vote-draft:${pollId}`;
}

// 保存領域が使えない環境（プライベートブラウズ等）でも画面を壊さないよう、失敗は「保存なし」として扱う
function readRaw(pollId: string): string | null {
  try {
    return window.localStorage.getItem(storageKey(pollId));
  } catch {
    return null;
  }
}

export function parseVoteDraft(raw: string | null): VoteDraft | null {
  if (!raw) return null;
  try {
    const parsed = voteDraftSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function saveVoteDraft(pollId: string, draft: VoteDraft): void {
  try {
    window.localStorage.setItem(storageKey(pollId), JSON.stringify(draft));
  } catch {
    // 保存できなくても投票は続けられるため、復元できないだけにとどめる
  }
}

// 送信が成功したら破棄する（SP6）
export function clearVoteDraft(pollId: string): void {
  try {
    window.localStorage.removeItem(storageKey(pollId));
  } catch {
    // 保存領域が使えない環境では、そもそも保存されていない
  }
}

// 同じタブ内での保存はフォームが状態として持っているため、変更の通知は受け取らない
const subscribe = () => () => {};

// 入力途中の内容を、初回描画の後に読み込む（外部リンクから戻ったときの復元。サーバー描画との不一致を避ける）
export function useVoteDraft(
  pollId: string,
): { isLoaded: false } | { isLoaded: true; draft: VoteDraft | null } {
  const getSnapshot = useCallback(() => readRaw(pollId), [pollId]);
  const raw = useSyncExternalStore(subscribe, getSnapshot, () => undefined);
  return useMemo(
    () =>
      raw === undefined
        ? { isLoaded: false }
        : { isLoaded: true, draft: parseVoteDraft(raw) },
    [raw],
  );
}
