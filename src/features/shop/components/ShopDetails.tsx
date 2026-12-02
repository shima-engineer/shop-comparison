import { cardValueText, type ShopCardView } from "../domain/toShopCardView";

type Props = {
  shop: ShopCardView;
};

const externalLinkProps = {
  target: "_blank",
  rel: "noreferrer noopener",
} as const;

// 画面遷移せず同じ画面内で開閉する（SP2）。選択中の候補・入力中の投票を失わないため
export function ShopDetails({ shop }: Props) {
  return (
    <details className="text-sm">
      <summary className="cursor-pointer underline">詳細</summary>
      <div className="mt-2 space-y-1 border-t pt-2">
        <p>営業時間: {cardValueText(shop.openingHours)}</p>
        <p>定休日: {cardValueText(shop.holidays)}</p>
        {shop.access ? <p>アクセス: {shop.access}</p> : null}
        <p className="text-xs text-muted-foreground">
          ※夜の○✕は営業時間から当サービスが判定した目安です
        </p>
        <p className="flex flex-wrap gap-x-3">
          {shop.pageUrl ? (
            <a href={shop.pageUrl} {...externalLinkProps} className="underline">
              ホットペッパーで見る
            </a>
          ) : null}
          <a
            href={shop.googleMapsUrl}
            {...externalLinkProps}
            className="underline"
          >
            Googleマップで口コミを見る
          </a>
        </p>
        <p className="text-xs text-muted-foreground">
          ※Googleマップでは別のお店が表示される場合があります
        </p>
      </div>
    </details>
  );
}
