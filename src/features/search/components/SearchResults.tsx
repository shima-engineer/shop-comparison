import { Button } from "@/components/ui/button";
import { ShopCard } from "@/features/shop/components/ShopCard";
import type { SearchResult } from "../domain/searchResultShop";
import { sortShops, type SortOrder } from "../domain/sortShops";
import { ResultsHeader } from "./ResultsHeader";

type Props = {
  result: SearchResult;
  sortOrder: SortOrder;
  visibleCount: number;
  onSortChange: (order: SortOrder) => void;
  onShowMore: () => void;
};

// 結果一覧（SP1）。並び替え・追加表示は取得済みの結果だけで行い、APIを呼び直さない
export function SearchResults({
  result,
  sortOrder,
  visibleCount,
  onSortChange,
  onShowMore,
}: Props) {
  const sorted = sortShops(result.shops, sortOrder);
  const visible = sorted.slice(0, visibleCount);

  return (
    <section className="space-y-3" aria-label="検索結果">
      <ResultsHeader
        total={result.total}
        fetchedCount={result.shops.length}
        sortOrder={sortOrder}
        onSortChange={onSortChange}
      />
      <ul className="space-y-3">
        {visible.map((shop) => (
          <li key={shop.card.id}>
            <ShopCard shop={shop.card} />
          </li>
        ))}
      </ul>
      {visible.length < sorted.length ? (
        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={onShowMore}
        >
          もっと見る
        </Button>
      ) : null}
    </section>
  );
}
