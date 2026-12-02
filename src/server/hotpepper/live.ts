import type {
  Shop,
  ShopMasters,
  ShopSearchConditions,
  ShopSearchResult,
} from "@/lib/shop";
import { requestHotpepper } from "./client";
import { toShop } from "./mapper";
import {
  budgetResponseSchema,
  genreResponseSchema,
  gourmetResponseSchema,
  middleAreaResponseSchema,
} from "./schema";

// 東京の大エリアコード（tech-stack.md T1 技術検証で確認）
const TOKYO_LARGE_AREA = "Z011";
const MAX_RESULTS = 100;
const RECOMMENDED_ORDER = "4";
const MAX_AREAS = 5;
const MAX_IDS = 20;

export async function searchShopsLive(
  conditions: ShopSearchConditions,
  apiKey: string,
): Promise<ShopSearchResult> {
  if (
    conditions.areaCodes.length === 0 ||
    conditions.areaCodes.length > MAX_AREAS
  ) {
    throw new Error(`エリアは1〜${MAX_AREAS}個で指定してください`);
  }
  const params: Record<string, string> = {
    middle_area: conditions.areaCodes.join(","),
    count: String(MAX_RESULTS),
    order: RECOMMENDED_ORDER,
  };
  if (conditions.keyword) params.keyword = conditions.keyword;
  if (conditions.genreCode) params.genre = conditions.genreCode;
  if (conditions.budgetCode) params.budget = conditions.budgetCode;
  if (conditions.nonSmoking) params.non_smoking = "1";
  if (conditions.lunch) params.lunch = "1";
  if (conditions.course) params.course = "1";
  if (conditions.privateRoom) params.private_room = "1";
  if (conditions.freeDrink) params.free_drink = "1";

  const data = await requestHotpepper(
    "gourmet",
    params,
    gourmetResponseSchema,
    {
      apiKey,
      cache: "no-store",
    },
  );
  const shops = (data.results.shop ?? []).map(toShop);
  return { total: data.results.results_available ?? shops.length, shops };
}

export async function getShopsByIdsLive(
  ids: string[],
  apiKey: string,
): Promise<Shop[]> {
  if (ids.length === 0) return [];
  if (ids.length > MAX_IDS) {
    throw new Error(`店舗IDは${MAX_IDS}件までです`);
  }
  const data = await requestHotpepper(
    "gourmet",
    { id: ids.join(","), count: String(ids.length) },
    gourmetResponseSchema,
    { apiKey, cache: "no-store" },
  );
  const byId = new Map(
    (data.results.shop ?? []).map((raw) => [raw.id, toShop(raw)]),
  );
  // 掲載終了などで返らない店舗は結果から除き、指定した順番を保つ（SP3・SP6）
  return ids.flatMap((id) => {
    const shop = byId.get(id);
    return shop ? [shop] : [];
  });
}

export async function getMastersLive(apiKey: string): Promise<ShopMasters> {
  const options = { apiKey };
  const [areas, genres, budgets] = await Promise.all([
    requestHotpepper(
      "middle_area",
      { large_area: TOKYO_LARGE_AREA },
      middleAreaResponseSchema,
      options,
    ),
    requestHotpepper("genre", {}, genreResponseSchema, options),
    requestHotpepper("budget", {}, budgetResponseSchema, options),
  ]);
  const toItems = (items: { code: string; name: string }[] | undefined) =>
    (items ?? []).map(({ code, name }) => ({ code, name }));
  return {
    areas: toItems(areas.results.middle_area),
    genres: toItems(genres.results.genre),
    budgets: toItems(budgets.results.budget),
  };
}
