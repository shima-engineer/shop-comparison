import { describe, expect, it } from "vitest";
import type { Shop } from "@/lib/shop";
import { toSearchResultShop } from "./searchResultShop";

const shop: Shop = {
  id: "J001",
  name: "架空酒場",
  photoUrl: null,
  genreName: "居酒屋",
  budget: { code: "B1", name: "3001～4000円", average: null },
  stationName: "渋谷",
  address: "東京都渋谷区架空1-1",
  access: null,
  capacity: 40,
  nonSmoking: "全面禁煙",
  lunch: "あり",
  course: "あり",
  privateRoom: null,
  freeDrink: null,
  open: "月～金: 17:00～23:00",
  close: "日",
  pageUrl: "https://example.com/J001",
};

describe("toSearchResultShop（検索結果の店舗データ）", () => {
  it("カードの表示内容と、並び替え用の予算の下限額・席数を持つ", () => {
    const result = toSearchResultShop(shop);
    expect(result.card.id).toBe("J001");
    expect(result.card.name).toBe("架空酒場");
    expect(result.budgetMin).toBe(3001);
    expect(result.capacity).toBe(40);
  });

  it("予算・席数がない店舗は並び替え用の値が null", () => {
    const result = toSearchResultShop({
      ...shop,
      budget: null,
      capacity: null,
    });
    expect(result.budgetMin).toBeNull();
    expect(result.capacity).toBeNull();
  });
});
