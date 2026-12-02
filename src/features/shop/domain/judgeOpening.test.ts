import { describe, expect, it } from "vitest";
import { judgeLunchOpening, judgeNightOpening } from "./judgeOpening";

// 営業時間の書き方は技術検証で確認した実APIのパターンを、架空の文章で再現している
describe("judgeNightOpening", () => {
  it.each([
    ["AC2-4 昼と夜の営業がある", "月～金 11:30～14:00、17:00～23:00", "open"],
    ["AC2-4 昼だけの営業", "11:00～15:00", "closed"],
    ["AC2-4 時刻が書かれていない", "要問合せ", "unknown"],
    [
      "L.O.の時刻が括弧内にあっても営業時間だけで判定する",
      "月～日: 11:00～15:00 （料理L.O. 22:30）",
      "closed",
    ],
    [
      "区切りなしで連結された時間帯を個別に読む",
      "月～日、祝日: 11:00～15:0017:00～23:00",
      "open",
    ],
    [
      "翌日にまたがる表記は夜営業あり",
      "月～土: 17:00～翌3:30 （料理L.O. 翌3:00）",
      "open",
    ],
    ["日付をまたぐ表記（終了が開始より前）は夜営業あり", "18:00～2:00", "open"],
    ["24:00まで営業は夜営業あり", "月～日: 17:00～24:00", "open"],
    [
      "17:00ちょうどに閉店する場合は夜営業なし（境界値）",
      "11:00～17:00",
      "closed",
    ],
    ["17:01まで営業は夜営業あり（境界値）", "11:00～17:01", "open"],
    ["17:00開店は夜営業あり（境界値）", "17:00～17:00", "open"],
    [
      "曜日で異なる営業のうち一つでも夜にあれば夜営業あり",
      "月～金: 11:30～14:00 土: 11:30～22:00",
      "open",
    ],
    ["全角の波ダッシュでも読める", "11:30〜14:00 18:00〜22:00", "open"],
  ])("%s", (_name, openingText, expected) => {
    expect(judgeNightOpening(openingText)).toBe(expected);
  });

  it("営業時間がない場合は未確認", () => {
    expect(judgeNightOpening(null)).toBe("unknown");
  });
});

describe("judgeLunchOpening", () => {
  it.each([
    ["あり", "open"],
    ["なし", "closed"],
    [null, "unknown"],
    ["不明な値", "unknown"],
  ] as const)("「%s」は %s", (lunch, expected) => {
    expect(judgeLunchOpening(lunch)).toBe(expected);
  });
});
