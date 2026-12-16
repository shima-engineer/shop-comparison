import { ShopCard } from "@/features/shop/components/ShopCard";
import { UnavailableShopCard } from "@/features/shop/components/UnavailableShopCard";
import { VacancyNotice } from "@/features/shop/components/VacancyNotice";
import type { CandidateShop } from "@/features/shop/domain/candidateShop";

export const UNAVAILABLE_SHOP_MESSAGE = "このお店の情報は取得できません";

type Props = {
  shops: CandidateShop[];
};

// SC-05 の候補カード（閲覧のみ）。取得できない店舗も「情報を取得できないお店」として残す（SP6）
export function CandidateShopList({ shops }: Props) {
  return (
    <div className="space-y-3">
      <VacancyNotice scope="list" />
      {/* 店舗写真を表示する画面に必要な表記（tech-stack.md T1・SP9） */}
      <p className="text-xs text-muted-foreground">
        画像提供：ホットペッパー グルメ
      </p>
      <ul className="space-y-3">
        {shops.map((shop) => (
          <li key={shop.shopId}>
            {shop.status === "available" ? (
              <ShopCard shop={shop.card} />
            ) : (
              <UnavailableShopCard message={UNAVAILABLE_SHOP_MESSAGE} />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
