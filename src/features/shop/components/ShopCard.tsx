import type { ReactNode } from "react";
import { cardValueText, type ShopCardView } from "../domain/toShopCardView";
import { ShopAttribute } from "./ShopAttribute";
import { ShopDetails } from "./ShopDetails";
import { ShopPhoto } from "./ShopPhoto";

type Props = {
  shop: ShopCardView;
  // 画面ごとに異なる操作部分（候補に追加・投票の選択・票数など）は外から差し込む（CLAUDE.md 5章）
  children?: ReactNode;
};

export function ShopCard({ shop, children }: Props) {
  const subtitle = [shop.genre, shop.station].filter(Boolean).join("｜");

  return (
    <article className="space-y-2 rounded-lg border p-3" aria-label={shop.name}>
      <div className="flex gap-3">
        <ShopPhoto name={shop.name} photoUrl={shop.photoUrl} />
        <div className="min-w-0 space-y-0.5">
          <h3 className="font-bold">{shop.name}</h3>
          {subtitle ? (
            <p className="text-sm text-muted-foreground">{subtitle}</p>
          ) : null}
          <p className="text-sm">予算: {cardValueText(shop.budget)}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1">
        <ShopAttribute label="禁煙" value={shop.nonSmoking} />
        <ShopAttribute label="昼" value={shop.lunch} />
        <ShopAttribute label="夜" value={shop.night} />
        <ShopAttribute label="コース" value={shop.course} valueIncludesLabel />
      </div>

      <ShopDetails shop={shop} />

      {children}
    </article>
  );
}
