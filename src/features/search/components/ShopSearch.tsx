"use client";

import type { ShopMasters } from "@/lib/shop";
import { useSavedSearch } from "../hooks/useSavedSearch";
import { SearchFormSkeleton } from "./SearchFormSkeleton";
import type { CardAction } from "./SearchResults";
import { SearchScreen } from "./SearchScreen";

type Props = {
  masters: ShopMasters;
  cardAction?: CardAction;
};

// 保存した検索条件・結果を読み込んでから検索画面を表示する（戻ったときの復元。SP1・AC1-7）
export function ShopSearch({ masters, cardAction }: Props) {
  const stored = useSavedSearch();
  if (!stored.isLoaded) return <SearchFormSkeleton />;
  return (
    <SearchScreen
      masters={masters}
      initial={stored.saved}
      cardAction={cardAction}
    />
  );
}
