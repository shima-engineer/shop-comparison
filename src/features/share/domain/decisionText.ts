import type { ShopCardView } from "@/features/shop/domain/toShopCardView";

export type DecisionShop = Pick<
  ShopCardView,
  "name" | "genre" | "budget" | "station" | "pageUrl"
>;

// 決定告知文（SP5）。管理URLは引数に取らず、告知文に入り得ないようにする
export function buildDecisionText(title: string, shop: DecisionShop): string {
  // 値が取れない項目は省き、「未確認」は共有文に書かない（SP5）
  const details = [
    shop.genre,
    shop.budget.kind === "value" ? shop.budget.text : null,
    shop.station,
  ].filter((detail): detail is string => Boolean(detail));

  return [
    `【${title}】お店が決まりました`,
    shop.name,
    ...(details.length > 0 ? [details.join("／")] : []),
    // 店舗URLが取れないときは見出しごと省く（ユーザー承認 #20）
    ...(shop.pageUrl ? ["▼お店の情報", shop.pageUrl] : []),
  ].join("\n");
}
