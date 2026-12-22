import { describe, expect, it } from "vitest";
import { countTimeBands, countVotes, type TallyAnswer } from "./tally";

const answers = (...pairs: [string, TallyAnswer["timeBand"]][]) =>
  pairs.map(([shopId, timeBand]) => ({ shopId, timeBand }));

describe("countVotes（店ごとの票数）", () => {
  it("AC7-1 A店3票・B店3票・C店0票のとき、A店とB店が同票で候補の順に並ぶ", () => {
    const result = countVotes(
      ["A", "B", "C"],
      answers(
        ["B", "EITHER"],
        ["A", "EITHER"],
        ["B", "EITHER"],
        ["A", "EITHER"],
        ["A", "EITHER"],
        ["B", "EITHER"],
      ),
    );

    expect(result).toEqual([
      { shopId: "A", position: 1, votes: 3, isTied: true },
      { shopId: "B", position: 2, votes: 3, isTied: true },
      { shopId: "C", position: 3, votes: 0, isTied: false },
    ]);
  });

  it("票数の多い順に並び、候補の順より票数を優先する", () => {
    const result = countVotes(
      ["A", "B", "C"],
      answers(["C", "EITHER"], ["C", "EITHER"], ["B", "EITHER"]),
    );

    expect(result.map((shop) => [shop.shopId, shop.votes])).toEqual([
      ["C", 2],
      ["B", 1],
      ["A", 0],
    ]);
    expect(result.every((shop) => !shop.isTied)).toBe(true);
  });

  it("0票どうしは同票としない", () => {
    const result = countVotes(["A", "B", "C"], answers(["A", "EITHER"]));
    expect(result.map((shop) => shop.isTied)).toEqual([false, false, false]);
  });

  it("候補が5店でも全店を返す", () => {
    expect(countVotes(["A", "B", "C", "D", "E"], [])).toHaveLength(5);
  });
});

describe("countTimeBands（時間帯の集計）", () => {
  it("5区分それぞれの人数を数え、回答のない区分は0人", () => {
    expect(
      countTimeBands(
        answers(
          ["A", "LUNCH_ONLY"],
          ["B", "PREFER_LUNCH"],
          ["A", "EITHER"],
          ["A", "EITHER"],
          ["C", "DINNER_ONLY"],
        ),
      ),
    ).toEqual({
      LUNCH_ONLY: 1,
      PREFER_LUNCH: 1,
      EITHER: 2,
      PREFER_DINNER: 0,
      DINNER_ONLY: 1,
    });
  });
});
