import type { ShopCardView } from "@/features/shop/domain/toShopCardView";

export type InvitationShop = Pick<
  ShopCardView,
  "name" | "genre" | "budget" | "station"
>;

type InvitationParams = {
  title: string;
  shops: InvitationShop[];
  pollUrl: string;
};

// 値が取れない項目は括弧内から省き、「未確認」は共有文に書かない（SP5）
function shopLine(shop: InvitationShop, index: number): string {
  const details = [
    shop.genre,
    shop.budget.kind === "value" ? shop.budget.text : null,
    shop.station,
  ].filter((detail): detail is string => Boolean(detail));
  const suffix = details.length > 0 ? `（${details.join("／")}）` : "";
  return `${index + 1}. ${shop.name}${suffix}`;
}

// 投票依頼文（SP5）。管理URLは引数に取らず、共有文に含められないようにする
export function buildInvitationText({
  title,
  shops,
  pollUrl,
}: InvitationParams): string {
  return [
    `【${title}】お店の投票をお願いします`,
    `候補は${shops.length}店です。`,
    ...shops.map(shopLine),
    "▼投票はこちら（ログイン不要・1分で完了）",
    pollUrl,
  ].join("\n");
}

// 管理URLを「LINEで自分に送る」ときの本文（SP5）
export function buildAdminUrlMemo(title: string, adminUrl: string): string {
  return `【幹事用・他の人に送らないでください】${title}\n${adminUrl}`;
}
