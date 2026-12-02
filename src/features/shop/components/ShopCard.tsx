import type { ReactNode } from "react";
import type { CardValue, ShopCardView } from "../domain/toShopCardView";

type Props = {
  shop: ShopCardView;
  // 画面ごとに異なる操作部分（候補に追加・投票の選択・票数など）は外から差し込む（CLAUDE.md 5章）
  children?: ReactNode;
};

const externalLinkProps = {
  target: "_blank",
  rel: "noreferrer noopener",
} as const;

type AttributeProps = {
  label: string;
  value: CardValue;
  // 値そのものに項目名を含む表示（例:「コースあり（…）」）は、ラベルを重ねない
  valueIncludesLabel?: boolean;
};

function Attribute({
  label,
  value,
  valueIncludesLabel = false,
}: AttributeProps) {
  if (value.kind === "unconfirmed") {
    // 判断に関わる項目は値がなくても消さず「未確認」と表示する（SP2）
    return (
      <span className="rounded border border-dashed px-1.5 py-0.5 text-xs text-muted-foreground">
        {label}: 未確認
      </span>
    );
  }
  return (
    <span className="rounded border px-1.5 py-0.5 text-xs">
      {valueIncludesLabel ? value.text : `${label}: ${value.text}`}
    </span>
  );
}

function DetailRow({ label, value }: { label: string; value: CardValue }) {
  return (
    <p>
      {label}: {value.kind === "value" ? value.text : "未確認"}
    </p>
  );
}

export function ShopCard({ shop, children }: Props) {
  const subtitle = [shop.genre, shop.station].filter(Boolean).join("｜");

  return (
    <article className="space-y-2 rounded-lg border p-3" aria-label={shop.name}>
      <div className="flex gap-3">
        {shop.photoUrl ? (
          // next/image は画像をVercel側で変換・キャッシュするため使わない（architecture.md D10）
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={shop.photoUrl}
            alt={`${shop.name}の写真`}
            width={84}
            height={84}
            loading="lazy"
            className="size-21 shrink-0 rounded object-cover"
          />
        ) : (
          <div className="flex size-21 shrink-0 items-center justify-center rounded bg-muted text-xs text-muted-foreground">
            写真なし
          </div>
        )}
        <div className="min-w-0 space-y-0.5">
          <h3 className="font-bold">{shop.name}</h3>
          {subtitle ? (
            <p className="text-sm text-muted-foreground">{subtitle}</p>
          ) : null}
          <p className="text-sm">
            予算: {shop.budget.kind === "value" ? shop.budget.text : "未確認"}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1">
        <Attribute label="禁煙" value={shop.nonSmoking} />
        <Attribute label="昼" value={shop.lunch} />
        <Attribute label="夜" value={shop.night} />
        <Attribute label="コース" value={shop.course} valueIncludesLabel />
      </div>

      {/* 画面遷移せず同じ画面内で開閉する（SP2）。選択中の候補・入力中の投票を失わないため */}
      <details className="text-sm">
        <summary className="cursor-pointer underline">詳細</summary>
        <div className="mt-2 space-y-1 border-t pt-2">
          <DetailRow label="営業時間" value={shop.openingHours} />
          <DetailRow label="定休日" value={shop.holidays} />
          {shop.access ? <p>アクセス: {shop.access}</p> : null}
          <p className="text-xs text-muted-foreground">
            ※夜の○✕は営業時間から当サービスが判定した目安です
          </p>
          <p className="flex flex-wrap gap-x-3">
            {shop.pageUrl ? (
              <a
                href={shop.pageUrl}
                {...externalLinkProps}
                className="underline"
              >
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

      {children}
    </article>
  );
}
