import type { SearchResultShop } from "./searchResultShop";

export const sortOrders = ["recommended", "budget", "capacity"] as const;
export type SortOrder = (typeof sortOrders)[number];

export const sortOrderLabels: Record<SortOrder, string> = {
  recommended: "おすすめ順",
  budget: "予算が安い順",
  capacity: "席数が多い順",
};

// 値が不明な店舗は末尾にし、同じ値の店舗はおすすめ順（APIの順序）を保つ（SP1）
function compareKnownFirst(
  a: number | null,
  b: number | null,
  compare: (a: number, b: number) => number,
): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return compare(a, b);
}

export function sortShops(
  shops: SearchResultShop[],
  order: SortOrder,
): SearchResultShop[] {
  if (order === "recommended") return shops;
  // sort は安定ソート（ES2019以降）のため、同じ値の店舗の順序は保たれる。古いLINE内ブラウザも考慮し toSorted は使わない
  if (order === "budget") {
    return [...shops].sort((a, b) =>
      compareKnownFirst(a.budgetMin, b.budgetMin, (x, y) => x - y),
    );
  }
  return [...shops].sort((a, b) =>
    compareKnownFirst(a.capacity, b.capacity, (x, y) => y - x),
  );
}
