import { useMemo, useSyncExternalStore } from "react";
import { savedSearchSchema, type SavedSearch } from "../schema";

const STORAGE_KEY = "shop-search";

// 保存領域が使えない環境（プライベートブラウズ等）でも画面を壊さないよう、失敗は「保存なし」として扱う（architecture.md 9章）
function readRaw(): string | null {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function parseSavedSearch(raw: string | null): SavedSearch | null {
  if (!raw) return null;
  try {
    const parsed = savedSearchSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function saveSearch(state: SavedSearch): void {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // 保存できなくても検索は続けられるため、復元できないだけにとどめる
  }
}

// 同じタブ内での保存は画面側が状態として持っているため、変更の通知は受け取らない
const subscribe = () => () => {};

// 保存した検索条件と結果を、初回描画の後に読み込む（サーバー描画との不一致を避ける。architecture.md 9章）
export function useSavedSearch():
  { isLoaded: false } | { isLoaded: true; saved: SavedSearch | null } {
  const raw = useSyncExternalStore(subscribe, readRaw, () => undefined);
  return useMemo(
    () =>
      raw === undefined
        ? { isLoaded: false }
        : { isLoaded: true, saved: parseSavedSearch(raw) },
    [raw],
  );
}
