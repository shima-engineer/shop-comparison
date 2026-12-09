import { describe, expect, it } from "vitest";
import type { Shop } from "@/lib/shop";
import { toSearchResultShop, type SearchResultShop } from "./searchResultShop";
import { sortShops } from "./sortShops";

const baseShop: Shop = {
  id: "",
  name: "架空食堂",
  photoUrl: null,
  genreName: null,
  budget: null,
  stationName: null,
  address: null,
  access: null,
  capacity: null,
  nonSmoking: null,
  lunch: null,
  course: null,
  privateRoom: null,
  freeDrink: null,
  open: null,
  close: null,
  pageUrl: null,
};

function shop(
  id: string,
  budgetName: string | null,
  capacity: number | null,
): SearchResultShop {
  return toSearchResultShop({
    ...baseShop,
    id,
    budget: budgetName ? { code: null, name: budgetName, average: null } : null,
    capacity,
  });
}

const ids = (shops: SearchResultShop[]) => shops.map((s) => s.card.id);

// APIのおすすめ順に並んだ結果
const shops = [
  shop("a", "3001～4000円", 20),
  shop("b", null, 100),
  shop("c", "1001～2000円", null),
  shop("d", "3001～4000円", 50),
  shop("e", "～1000円", 20),
];

describe("sortShops（並び替え）", () => {
  it("おすすめ順はAPIの順序のまま", () => {
    expect(ids(sortShops(shops, "recommended"))).toEqual([
      "a",
      "b",
      "c",
      "d",
      "e",
    ]);
  });

  it("予算が安い順は下限額の昇順で、同額はおすすめ順を保ち、予算不明は末尾", () => {
    expect(ids(sortShops(shops, "budget"))).toEqual(["e", "c", "a", "d", "b"]);
  });

  it("席数が多い順は席数の降順で、同数はおすすめ順を保ち、不明は末尾", () => {
    expect(ids(sortShops(shops, "capacity"))).toEqual([
      "b",
      "d",
      "a",
      "e",
      "c",
    ]);
  });

  it("元の配列を変更しない", () => {
    sortShops(shops, "budget");
    expect(ids(shops)).toEqual(["a", "b", "c", "d", "e"]);
  });

  it("0件でも並び替えられる", () => {
    expect(sortShops([], "capacity")).toEqual([]);
  });
});
