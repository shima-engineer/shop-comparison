import type { SortOrder } from "./sortShops";

// 件数の表示（SP1）。APIからは最大100件だけ取得するため、それを超える場合は表示できる上限も示す
export function resultCountText(total: number, fetchedCount: number): string {
  if (total > fetchedCount) {
    return `条件に合うお店: ${total}件中${fetchedCount}件まで表示`;
  }
  return `条件に合うお店: ${total}件`;
}

// 並び順の注記（SP1）
export function sortNoteText(
  order: SortOrder,
  total: number,
  fetchedCount: number,
): string | null {
  if (order === "recommended") return "ホットペッパーのおすすめ順";
  if (total > fetchedCount) return "おすすめ上位100件の中での並び替え";
  return null;
}
