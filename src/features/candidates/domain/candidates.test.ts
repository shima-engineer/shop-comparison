import { describe, expect, it } from "vitest";
import {
  addCandidate,
  canAddCandidate,
  remainingToMinimum,
  removeCandidate,
} from "./candidates";

describe("addCandidate（候補に追加）", () => {
  it("選んだ順に追加する", () => {
    expect(addCandidate(["a", "b"], "c")).toEqual(["a", "b", "c"]);
  });

  it("選択済みの店舗は重複して追加しない", () => {
    expect(addCandidate(["a", "b"], "a")).toEqual(["a", "b"]);
  });

  it("AC3-2 5店選択済みのときは6店目を追加しない", () => {
    const five = ["a", "b", "c", "d", "e"];
    expect(addCandidate(five, "f")).toEqual(five);
  });
});

describe("removeCandidate（候補から外す）", () => {
  it("指定した店舗だけを外し、残りの順序を保つ", () => {
    expect(removeCandidate(["a", "b", "c"], "b")).toEqual(["a", "c"]);
  });

  it("選択されていない店舗を指定しても変わらない", () => {
    expect(removeCandidate(["a"], "x")).toEqual(["a"]);
  });
});

describe("canAddCandidate（追加できるか）", () => {
  it("4店までは追加でき、5店で追加できない", () => {
    expect(canAddCandidate(["a", "b", "c", "d"])).toBe(true);
    expect(canAddCandidate(["a", "b", "c", "d", "e"])).toBe(false);
  });
});

describe("remainingToMinimum（あと何店必要か）", () => {
  it.each([
    [[], 2],
    [["a"], 1],
    [["a", "b"], 0],
    [["a", "b", "c", "d", "e"], 0],
  ])("%j のときは %i 店", (shopIds, expected) => {
    expect(remainingToMinimum(shopIds)).toBe(expected);
  });
});
