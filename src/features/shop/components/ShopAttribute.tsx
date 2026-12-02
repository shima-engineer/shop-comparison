import type { CardValue } from "../domain/toShopCardView";

type Props = {
  label: string;
  value: CardValue;
  // 値そのものに項目名を含む表示（例:「コースあり（…）」）は、ラベルを重ねない
  valueIncludesLabel?: boolean;
};

export function ShopAttribute({
  label,
  value,
  valueIncludesLabel = false,
}: Props) {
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
