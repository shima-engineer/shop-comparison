import type { Shop } from "@/lib/shop";
import {
  toShopCardView,
  type ShopCardView,
} from "@/features/shop/domain/toShopCardView";

// 候補一覧（SC-02）に渡す店舗。掲載終了などで取得できない店舗も、外せるように一覧に残す（SP3）
export type CandidateShop =
  | { shopId: string; status: "available"; card: ShopCardView }
  | { shopId: string; status: "unavailable" };

// 選んだ順（shopIds の順）に並べ、取得できなかった店舗は「取得できない」とする
export function toCandidateShops(
  shopIds: string[],
  shops: Shop[],
): CandidateShop[] {
  const byId = new Map(shops.map((shop) => [shop.id, shop]));
  return shopIds.map((shopId) => {
    const shop = byId.get(shopId);
    return shop
      ? { shopId, status: "available", card: toShopCardView(shop) }
      : { shopId, status: "unavailable" };
  });
}
