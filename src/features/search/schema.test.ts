import { describe, expect, it } from "vitest";
import {
  defaultSearchFormValues,
  searchConditionsSchema,
  toShopSearchConditions,
  type SearchFormInput,
} from "./schema";

const parse = (override: Partial<SearchFormInput>) =>
  searchConditionsSchema.safeParse({ ...defaultSearchFormValues, ...override });

describe("searchConditionsSchema", () => {
  it.each([
    ["AC1-1 エリア0個はエラー", [], false],
    ["エリア1個は有効", ["A1"], true],
    ["エリア5個は有効（境界値）", ["A1", "A2", "A3", "A4", "A5"], true],
    [
      "エリア6個はエラー（境界値）",
      ["A1", "A2", "A3", "A4", "A5", "A6"],
      false,
    ],
  ])("%s", (_name, areaCodes, valid) => {
    expect(parse({ areaCodes }).success).toBe(valid);
  });

  it("エリア未選択のエラーメッセージ", () => {
    const result = parse({ areaCodes: [] });
    expect(result.success ? null : result.error.issues[0]?.message).toBe(
      "エリアを選択してください",
    );
  });

  it("キーワードの前後の空白を除き、空白のみは未入力として扱う", () => {
    const trimmed = parse({ areaCodes: ["A1"], keyword: "  渋谷  " });
    const blank = parse({ areaCodes: ["A1"], keyword: "   " });
    expect(trimmed.success && trimmed.data.keyword).toBe("渋谷");
    expect(blank.success && blank.data.keyword).toBe("");
  });

  it("キーワードは50文字まで（境界値）", () => {
    expect(parse({ areaCodes: ["A1"], keyword: "あ".repeat(50) }).success).toBe(
      true,
    );
    expect(parse({ areaCodes: ["A1"], keyword: "あ".repeat(51) }).success).toBe(
      false,
    );
  });
});

describe("toShopSearchConditions", () => {
  it("指定なし・未入力・オフの条件は含めない", () => {
    const values = searchConditionsSchema.parse({
      ...defaultSearchFormValues,
      areaCodes: ["A1"],
    });
    expect(toShopSearchConditions(values)).toEqual({ areaCodes: ["A1"] });
  });

  it("指定した条件だけを検索条件にする", () => {
    const values = searchConditionsSchema.parse({
      ...defaultSearchFormValues,
      areaCodes: ["A1", "A2"],
      keyword: "焼鳥",
      genreCode: "G1",
      nonSmoking: true,
      course: true,
    });
    expect(toShopSearchConditions(values)).toEqual({
      areaCodes: ["A1", "A2"],
      keyword: "焼鳥",
      genreCode: "G1",
      nonSmoking: true,
      course: true,
    });
  });
});
