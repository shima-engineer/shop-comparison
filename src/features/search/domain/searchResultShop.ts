import type { Shop } from "@/lib/shop";
import {
  toShopCardView,
  type ShopCardView,
} from "@/features/shop/domain/toShopCardView";
import { budgetLowerBound } from "./budgetLowerBound";

// 検索結果としてブラウザに渡す店舗データ。カードの表示内容と、ブラウザ内の並び替えに使う値だけを持つ（SP1）
export type SearchResultShop = {
  card: ShopCardView;
  budgetMin: number | null;
  capacity: number | null;
};

export type SearchResult = {
  total: number;
  shops: SearchResultShop[];
};

export function toSearchResultShop(shop: Shop): SearchResultShop {
  return {
    card: toShopCardView(shop),
    budgetMin: budgetLowerBound(shop.budget?.name ?? null),
    capacity: shop.capacity,
  };
}
