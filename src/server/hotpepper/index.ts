import "server-only";
import { cacheLife } from "next/cache";
import { getServerEnv } from "@/lib/env";
import type {
  Shop,
  ShopMasters,
  ShopSearchConditions,
  ShopSearchResult,
} from "@/lib/shop";
import { getMastersLive, getShopsByIdsLive, searchShopsLive } from "./live";
import { getMastersMock, getShopsByIdsMock, searchShopsMock } from "./mock";

export { HotpepperError, type HotpepperErrorKind } from "./client";

function liveApiKey(): string | null {
  const env = getServerEnv();
  if (env.HOTPEPPER_MODE === "mock") return null;
  // live モードでは環境変数の検証でAPIキーの存在が保証されている（src/lib/env.ts）
  return env.HOTPEPPER_API_KEY ?? null;
}

export async function searchShops(
  conditions: ShopSearchConditions,
): Promise<ShopSearchResult> {
  const apiKey = liveApiKey();
  return apiKey
    ? searchShopsLive(conditions, apiKey)
    : searchShopsMock(conditions);
}

export async function getShopsByIds(ids: string[]): Promise<Shop[]> {
  const apiKey = liveApiKey();
  return apiKey ? getShopsByIdsLive(ids, apiKey) : getShopsByIdsMock(ids);
}

export async function getMasters(): Promise<ShopMasters> {
  const apiKey = liveApiKey();
  return apiKey ? getCachedMasters() : getMastersMock();
}

// APIキーをキャッシュのキー（引数）に含めないよう、キャッシュの内側で環境変数から読む
async function getCachedMasters(): Promise<ShopMasters> {
  "use cache";
  // 規約の「キャッシュは24時間以内に更新」を超えないよう、23時間で再取得を始め、24時間で必ず破棄する（tech-stack.md T1）
  cacheLife({ stale: 60 * 60, revalidate: 60 * 60 * 23, expire: 60 * 60 * 24 });
  const apiKey = liveApiKey();
  if (!apiKey) return getMastersMock();
  return getMastersLive(apiKey);
}
