import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SavedSearch } from "../schema";
import { parseSavedSearch, saveSearch, useSavedSearch } from "./useSavedSearch";

const saved: SavedSearch = {
  conditions: { areaCodes: ["A1"], nonSmoking: true },
  result: {
    total: 1,
    shops: [
      {
        card: {
          id: "J001",
          name: "架空酒場",
          photoUrl: null,
          genre: null,
          station: null,
          access: null,
          budget: { kind: "value", text: "3,001〜4,000円" },
          nonSmoking: { kind: "unconfirmed" },
          lunch: { kind: "unconfirmed" },
          night: { kind: "unconfirmed" },
          course: { kind: "unconfirmed" },
          privateRoom: { kind: "unconfirmed" },
          freeDrink: { kind: "unconfirmed" },
          openingHours: { kind: "unconfirmed" },
          holidays: { kind: "unconfirmed" },
          pageUrl: null,
          googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=x",
        },
        budgetMin: 3001,
        capacity: null,
      },
    ],
  },
  sortOrder: "budget",
  visibleCount: 40,
};

describe("useSavedSearch（検索条件・結果の保存と復元）", () => {
  afterEach(() => {
    window.sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it("AC1-7 保存した検索条件と結果を読み込める", () => {
    saveSearch(saved);
    const { result } = renderHook(() => useSavedSearch());
    expect(result.current).toEqual({ isLoaded: true, saved });
  });

  it("保存がなければ saved は null", () => {
    const { result } = renderHook(() => useSavedSearch());
    expect(result.current).toEqual({ isLoaded: true, saved: null });
  });

  it("保存領域が使えない環境でも例外を出さず、保存なしとして扱う", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });

    expect(() => saveSearch(saved)).not.toThrow();
    const { result } = renderHook(() => useSavedSearch());
    expect(result.current).toEqual({ isLoaded: true, saved: null });
  });

  it.each([
    ["JSONでない値", "{"],
    ["形が違う値", JSON.stringify({ conditions: { areaCodes: [] } })],
    ["並び順が不正", JSON.stringify({ ...saved, sortOrder: "rating" })],
  ])("%sは復元しない", (_, raw) => {
    expect(parseSavedSearch(raw)).toBeNull();
  });
});
