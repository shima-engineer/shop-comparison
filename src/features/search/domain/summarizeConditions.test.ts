import { describe, expect, it } from "vitest";
import type { ShopMasters } from "@/lib/shop";
import { summarizeConditions } from "./summarizeConditions";

const masters: ShopMasters = {
  areas: [
    { code: "A1", name: "渋谷" },
    { code: "A2", name: "新宿" },
  ],
  genres: [{ code: "G1", name: "居酒屋" }],
  budgets: [{ code: "B1", name: "3001～4000円" }],
};

describe("summarizeConditions（条件の要約）", () => {
  it("エリア・ジャンル・こだわりを「／」でつなぐ", () => {
    expect(
      summarizeConditions(
        { areaCodes: ["A1", "A2"], genreCode: "G1", nonSmoking: true },
        masters,
      ),
    ).toBe("渋谷・新宿／居酒屋／禁煙席あり");
  });

  it("すべての条件を指定した場合", () => {
    expect(
      summarizeConditions(
        {
          areaCodes: ["A1"],
          keyword: "焼鳥",
          genreCode: "G1",
          budgetCode: "B1",
          nonSmoking: true,
          lunch: true,
          course: true,
        },
        masters,
      ),
    ).toBe(
      "渋谷／焼鳥／居酒屋／予算3001～4000円／禁煙席あり／ランチあり／コースあり",
    );
  });

  it("エリアのみの場合はエリアだけ", () => {
    expect(summarizeConditions({ areaCodes: ["A2"] }, masters)).toBe("新宿");
  });

  it("マスタにないコードは表示しない", () => {
    expect(
      summarizeConditions({ areaCodes: ["A1", "X9"], genreCode: "X" }, masters),
    ).toBe("渋谷");
  });
});
