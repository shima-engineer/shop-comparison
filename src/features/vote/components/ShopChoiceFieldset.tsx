import type { UseFormRegisterReturn } from "react-hook-form";
import { ShopCard } from "@/features/shop/components/ShopCard";
import { UnavailableShopCard } from "@/features/shop/components/UnavailableShopCard";
import { VacancyNotice } from "@/features/shop/components/VacancyNotice";
import type { CandidateShop } from "@/features/shop/domain/candidateShop";
import { UNAVAILABLE_SHOP_MESSAGE } from "./CandidateShopList";

type Props = {
  shops: CandidateShop[];
  registration: UseFormRegisterReturn<"shopId">;
  error?: string;
};

// SC-05 ②行きたいお店の単一選択（SP6）。新規の投票と変更で使う
export function ShopChoiceFieldset({ shops, registration, error }: Props) {
  return (
    <fieldset className="space-y-3">
      <legend className="font-bold">② 行きたいお店を1つ選ぶ</legend>
      <VacancyNotice scope="list" />
      {/* 店舗写真を表示する画面に必要な表記（tech-stack.md T1・SP9） */}
      <p className="text-xs text-muted-foreground">
        画像提供：ホットペッパー グルメ
      </p>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <ul className="space-y-3">
        {shops.map((shop) => {
          const choice = (
            <label className="flex items-center justify-center gap-2 rounded-md border p-3 text-sm font-medium has-checked:border-primary has-checked:bg-muted">
              <input type="radio" value={shop.shopId} {...registration} />
              このお店に投票
            </label>
          );
          return (
            <li key={shop.shopId}>
              {/* 取得できない店舗も選択は可能（SP6） */}
              {shop.status === "available" ? (
                <ShopCard shop={shop.card}>{choice}</ShopCard>
              ) : (
                <UnavailableShopCard message={UNAVAILABLE_SHOP_MESSAGE}>
                  {choice}
                </UnavailableShopCard>
              )}
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}
