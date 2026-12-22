import { describe, expect, it } from "vitest";
import { sortRespondentNames } from "./respondentNames";

describe("sortRespondentNames（回答者名の並び）", () => {
  it("AC7-5 五十音順に並べ、ひらがな・カタカナは同じ並びとして扱う", () => {
    expect(
      sortRespondentNames(["ゆう", "たろう", "ケン", "みさき", "はなこ"]),
    ).toEqual(["ケン", "たろう", "はなこ", "みさき", "ゆう"]);
  });

  it("元の配列は変えない", () => {
    const names = ["たろう", "あい"];
    sortRespondentNames(names);
    expect(names).toEqual(["たろう", "あい"]);
  });
});
