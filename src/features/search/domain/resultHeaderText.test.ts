import { describe, expect, it } from "vitest";
import { resultCountText, sortNoteText } from "./resultHeaderText";

describe("resultCountText（件数の表示）", () => {
  it("100件以下は件数のみ", () => {
    expect(resultCountText(100, 100)).toBe("条件に合うお店: 100件");
    expect(resultCountText(1, 1)).toBe("条件に合うお店: 1件");
  });

  it("100件を超える場合は「◯件中100件まで表示」", () => {
    expect(resultCountText(101, 100)).toBe(
      "条件に合うお店: 101件中100件まで表示",
    );
  });
});

describe("sortNoteText（並び順の注記）", () => {
  it("おすすめ順は「ホットペッパーのおすすめ順」", () => {
    expect(sortNoteText("recommended", 30, 30)).toBe(
      "ホットペッパーのおすすめ順",
    );
  });

  it("100件を超える場合の並び替えは上位100件の中での並び替えと示す", () => {
    expect(sortNoteText("budget", 101, 100)).toBe(
      "おすすめ上位100件の中での並び替え",
    );
    expect(sortNoteText("capacity", 500, 100)).toBe(
      "おすすめ上位100件の中での並び替え",
    );
  });

  it("100件以下の並び替えには注記を付けない", () => {
    expect(sortNoteText("budget", 100, 100)).toBeNull();
  });
});
