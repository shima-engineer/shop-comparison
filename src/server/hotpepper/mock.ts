import type {
  Shop,
  ShopMasters,
  ShopSearchConditions,
  ShopSearchResult,
} from "@/lib/shop";
import { mockMasters, mockShops, type MockShop } from "./mockData";

const MAX_RESULTS = 100;

const startsWithAvailable = (value: string | null) =>
  value?.startsWith("あり") ?? false;

// 実APIの絞り込みに近い振る舞いを再現する（禁煙席ありは「一部禁煙」も含む。SP2）
function matches(
  { shop, areaCode, genreCode }: MockShop,
  conditions: ShopSearchConditions,
): boolean {
  if (!conditions.areaCodes.includes(areaCode)) return false;
  if (conditions.genreCode && genreCode !== conditions.genreCode) return false;
  if (conditions.budgetCode && shop.budget?.code !== conditions.budgetCode)
    return false;
  if (conditions.keyword) {
    const haystack = [shop.name, shop.stationName, shop.genreName].join(" ");
    if (!haystack.includes(conditions.keyword)) return false;
  }
  if (
    conditions.nonSmoking &&
    !(shop.nonSmoking === "全面禁煙" || shop.nonSmoking === "一部禁煙")
  )
    return false;
  if (conditions.lunch && shop.lunch !== "あり") return false;
  if (conditions.course && shop.course !== "あり") return false;
  if (conditions.privateRoom && !startsWithAvailable(shop.privateRoom))
    return false;
  if (conditions.freeDrink && !startsWithAvailable(shop.freeDrink))
    return false;
  return true;
}

export async function searchShopsMock(
  conditions: ShopSearchConditions,
): Promise<ShopSearchResult> {
  const matched = mockShops.filter((mock) => matches(mock, conditions));
  return {
    total: matched.length,
    shops: matched.slice(0, MAX_RESULTS).map((mock) => mock.shop),
  };
}

export async function getShopsByIdsMock(ids: string[]): Promise<Shop[]> {
  return ids.flatMap((id) => {
    const mock = mockShops.find((candidate) => candidate.shop.id === id);
    return mock ? [mock.shop] : [];
  });
}

export async function getMastersMock(): Promise<ShopMasters> {
  return mockMasters;
}
