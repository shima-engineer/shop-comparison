import { useMemo, useSyncExternalStore } from "react";
import { addCandidate, removeCandidate } from "../domain/candidates";
import { isCandidatesExpired } from "../domain/expiry";
import { storedCandidatesSchema } from "../schema";

const STORAGE_KEY = "candidates";

// 同じ画面内の複数の部品（各カードのボタン・候補バー）に変更を伝えるための購読者
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  // 別のタブでの変更も反映する
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

// 保存領域が使えない環境（プライベートブラウズ等）でも選択できるよう、その画面を開いている間だけメモリに持つ（architecture.md 9章）
let memoryRaw: string | null = null;

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return memoryRaw;
  }
}

export function parseCandidates(raw: string | null, now: number): string[] {
  if (!raw) return [];
  try {
    const parsed = storedCandidatesSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return [];
    if (isCandidatesExpired(parsed.data.updatedAt, now)) return [];
    return parsed.data.shopIds;
  } catch {
    return [];
  }
}

// 描画中に現在時刻を使わないよう、期限の判定は保存値を読み出す時点で行い、画面には店舗IDの一覧（JSON）だけを渡す
function readShopIdsSnapshot(): string {
  return JSON.stringify(parseCandidates(readRaw(), Date.now()));
}

function toShopIds(snapshot: string): string[] {
  const parsed = storedCandidatesSchema.shape.shopIds.safeParse(
    JSON.parse(snapshot),
  );
  return parsed.success ? parsed.data : [];
}

function write(shopIds: string[]) {
  const raw = JSON.stringify({ shopIds, updatedAt: Date.now() });
  try {
    window.localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    // 保存できない環境では再読み込み後に選択が残らないが、画面の操作は続けられる
    memoryRaw = raw;
  }
  for (const listener of listeners) listener();
}

function update(change: (shopIds: string[]) => string[]) {
  write(change(parseCandidates(readRaw(), Date.now())));
}

// 投票ページの作成後に候補の選択を破棄する（SP3・SP4）
export function clearCandidates() {
  memoryRaw = null;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // 保存領域が使えない環境では、メモリ上の選択を消すだけでよい
  }
  for (const listener of listeners) listener();
}

export function addToCandidates(shopId: string) {
  update((shopIds) => addCandidate(shopIds, shopId));
}

export function removeFromCandidates(shopId: string) {
  update((shopIds) => removeCandidate(shopIds, shopId));
}

// 候補の選択（店舗IDのみ。サーバーには送らない）を、初回描画の後に読み込む（architecture.md 9章・10.1）
export function useCandidates():
  { isLoaded: false } | { isLoaded: true; shopIds: string[] } {
  const snapshot = useSyncExternalStore(
    subscribe,
    readShopIdsSnapshot,
    () => undefined,
  );
  return useMemo(
    () =>
      snapshot === undefined
        ? { isLoaded: false }
        : { isLoaded: true, shopIds: toShopIds(snapshot) },
    [snapshot],
  );
}
