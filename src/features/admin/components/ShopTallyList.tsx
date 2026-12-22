import { ShopCard } from "@/features/shop/components/ShopCard";
import { UnavailableShopCard } from "@/features/shop/components/UnavailableShopCard";
import type { ShopTally } from "../queries";

type Props = {
  tallies: ShopTally[];
};

// SC-04 ④お店ごとの集計（票数順）。票数・同票・参加できない可能性（SP7）
export function ShopTallyList({ tallies }: Props) {
  return (
    <ol className="space-y-3">
      {tallies.map((tally) => {
        const result = (
          <div className="space-y-1">
            <p className="flex items-center gap-2 font-bold">
              {tally.votes}票
              {tally.isTied ? (
                <span className="rounded border px-1.5 py-0.5 text-xs">
                  同票
                </span>
              ) : null}
            </p>
            {tally.risks.map((risk) => (
              <p key={risk} className="text-sm text-destructive">
                {risk}
              </p>
            ))}
          </div>
        );
        return (
          <li key={tally.shopId}>
            {tally.card ? (
              <ShopCard shop={tally.card}>{result}</ShopCard>
            ) : (
              <UnavailableShopCard
                message={`候補${tally.position}（情報を取得できませんでした）`}
              >
                {result}
              </UnavailableShopCard>
            )}
          </li>
        );
      })}
    </ol>
  );
}
