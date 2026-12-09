import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CANDIDATES_TTL_MS } from "../domain/expiry";
import {
  addToCandidates,
  clearCandidates,
  parseCandidates,
  removeFromCandidates,
  useCandidates,
} from "./useCandidates";

const STORAGE_KEY = "candidates";

describe("useCandidates（候補の保存と復元）", () => {
  afterEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it("追加・外すと、同じ画面のすべての部品に反映され、店舗IDと操作日時を保存する", () => {
    const first = renderHook(() => useCandidates());
    const second = renderHook(() => useCandidates());

    act(() => {
      addToCandidates("J1");
      addToCandidates("J2");
      removeFromCandidates("J1");
    });

    expect(first.result.current).toEqual({ isLoaded: true, shopIds: ["J2"] });
    expect(second.result.current).toEqual({ isLoaded: true, shopIds: ["J2"] });
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "");
    expect(stored).toEqual({ shopIds: ["J2"], updatedAt: expect.any(Number) });
  });

  it("候補の選択を破棄すると、保存した値も消え、画面の部品に反映される", () => {
    const { result } = renderHook(() => useCandidates());
    act(() => {
      addToCandidates("J1");
      clearCandidates();
    });

    expect(result.current).toEqual({ isLoaded: true, shopIds: [] });
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("AC3-4 保存した選択を読み込める（再読み込み後の復元）", () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ shopIds: ["J1", "J2"], updatedAt: Date.now() }),
    );
    const { result } = renderHook(() => useCandidates());
    expect(result.current).toEqual({ isLoaded: true, shopIds: ["J1", "J2"] });
  });

  it("保存領域が使えない環境でも、画面を開いている間は選択できる", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    const { result } = renderHook(() => useCandidates());

    act(() => addToCandidates("J1"));

    expect(result.current).toEqual({ isLoaded: true, shopIds: ["J1"] });
  });
});

describe("parseCandidates（保存値の検証）", () => {
  const now = Date.UTC(2026, 11, 9);

  it("最終操作から24時間未満の選択は復元する", () => {
    const raw = JSON.stringify({
      shopIds: ["J1"],
      updatedAt: now - CANDIDATES_TTL_MS + 1,
    });
    expect(parseCandidates(raw, now)).toEqual(["J1"]);
  });

  it("最終操作から24時間たった選択は破棄する", () => {
    const raw = JSON.stringify({
      shopIds: ["J1"],
      updatedAt: now - CANDIDATES_TTL_MS,
    });
    expect(parseCandidates(raw, now)).toEqual([]);
  });

  it.each([
    ["保存なし", null],
    ["JSONでない値", "{"],
    ["形が違う値", JSON.stringify({ shopIds: "J1", updatedAt: now })],
    [
      "6店以上",
      JSON.stringify({
        shopIds: ["1", "2", "3", "4", "5", "6"],
        updatedAt: now,
      }),
    ],
  ])("%sは選択なしとして扱う", (_, raw) => {
    expect(parseCandidates(raw, now)).toEqual([]);
  });
});
