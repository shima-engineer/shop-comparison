"use client";

import { useRef, useState } from "react";
import { ErrorMessage } from "@/components/feedback/ErrorMessage";
import { ShopCardSkeleton } from "@/features/shop/components/ShopCardSkeleton";
import type { ShopMasters, ShopSearchConditions } from "@/lib/shop";
import { searchShops } from "../actions";
import type { SearchResult } from "../domain/searchResultShop";
import type { SortOrder } from "../domain/sortShops";
import { summarizeConditions } from "../domain/summarizeConditions";
import { saveSearch } from "../hooks/useSavedSearch";
import { toSearchFormInput, type SavedSearch } from "../schema";
import { SearchForm } from "./SearchForm";
import { SearchResults, type CardAction } from "./SearchResults";
import { SearchSummary } from "./SearchSummary";

const PAGE_SIZE = 20;

const NETWORK_ERROR_MESSAGE =
  "通信できませんでした。電波の良い場所で再試行してください";

type Outcome =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "success"; result: SearchResult }
  | { kind: "error"; message: string };

type Props = {
  masters: ShopMasters;
  initial: SavedSearch | null;
  cardAction?: CardAction;
};

const hasShops = (result: SearchResult) => result.shops.length > 0;

// SC-01 の検索条件と結果（SP1）
export function SearchScreen({ masters, initial, cardAction }: Props) {
  const [conditions, setConditions] = useState<ShopSearchConditions | null>(
    initial?.conditions ?? null,
  );
  const [outcome, setOutcome] = useState<Outcome>(
    initial ? { kind: "success", result: initial.result } : { kind: "idle" },
  );
  const [sortOrder, setSortOrder] = useState<SortOrder>(
    initial?.sortOrder ?? "recommended",
  );
  const [visibleCount, setVisibleCount] = useState(
    initial?.visibleCount ?? PAGE_SIZE,
  );
  // 0件のときは条件を見直せるよう、条件欄を開いたままにする（SC-01）
  const [isFormOpen, setIsFormOpen] = useState(
    !initial || !hasShops(initial.result),
  );
  // ボタンの無効化が反映される前の連打でも、検索を1回だけにする（AC1-6）
  const isSearchingRef = useRef(false);

  async function runSearch(next: ShopSearchConditions) {
    if (isSearchingRef.current) return;
    isSearchingRef.current = true;
    setConditions(next);
    setOutcome({ kind: "loading" });
    try {
      const response = await searchShops(next);
      if (!response.ok) {
        setOutcome({ kind: "error", message: response.error.message });
        return;
      }
      setOutcome({ kind: "success", result: response.data });
      setVisibleCount(PAGE_SIZE);
      setIsFormOpen(!hasShops(response.data));
      saveSearch({
        conditions: next,
        result: response.data,
        sortOrder,
        visibleCount: PAGE_SIZE,
      });
    } catch {
      // Server Action の呼び出し自体が失敗した場合（通信できない等）
      setOutcome({ kind: "error", message: NETWORK_ERROR_MESSAGE });
    } finally {
      isSearchingRef.current = false;
    }
  }

  function updateView(nextSortOrder: SortOrder, nextVisibleCount: number) {
    setSortOrder(nextSortOrder);
    setVisibleCount(nextVisibleCount);
    if (conditions && outcome.kind === "success") {
      saveSearch({
        conditions,
        result: outcome.result,
        sortOrder: nextSortOrder,
        visibleCount: nextVisibleCount,
      });
    }
  }

  return (
    <div className="space-y-4">
      {conditions && !isFormOpen ? (
        <SearchSummary
          summary={summarizeConditions(conditions, masters)}
          onEdit={() => setIsFormOpen(true)}
        />
      ) : null}
      {/* 折りたたんでも入力中の条件を保つため、フォームは消さずに隠す */}
      <div hidden={!isFormOpen}>
        <SearchForm
          masters={masters}
          onSearch={runSearch}
          defaultValues={
            initial ? toSearchFormInput(initial.conditions) : undefined
          }
        />
      </div>

      {outcome.kind === "idle" ? (
        <p className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
          エリアを選んで検索してください
        </p>
      ) : null}
      {outcome.kind === "loading" ? <ShopCardSkeleton label="検索中" /> : null}
      {outcome.kind === "error" ? (
        <ErrorMessage
          message={outcome.message}
          onRetry={conditions ? () => void runSearch(conditions) : undefined}
        />
      ) : null}
      {outcome.kind === "success" && !hasShops(outcome.result) ? (
        <p
          role="status"
          className="rounded-md border border-dashed p-4 text-sm"
        >
          条件に合うお店が見つかりませんでした。こだわり条件やキーワードを減らしてみてください
        </p>
      ) : null}
      {outcome.kind === "success" && hasShops(outcome.result) ? (
        <SearchResults
          result={outcome.result}
          sortOrder={sortOrder}
          visibleCount={visibleCount}
          onSortChange={(order) => updateView(order, visibleCount)}
          onShowMore={() => updateView(sortOrder, visibleCount + PAGE_SIZE)}
          cardAction={cardAction}
        />
      ) : null}
    </div>
  );
}
