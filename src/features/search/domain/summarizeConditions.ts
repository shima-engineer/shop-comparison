import type { MasterItem, ShopMasters, ShopSearchConditions } from "@/lib/shop";

const nameOf = (items: MasterItem[], code: string | undefined) =>
  code ? items.find((item) => item.code === code)?.name : undefined;

// 検索後に条件欄を折りたたんだときの1行の要約（例:「渋谷・新宿／居酒屋／禁煙席あり」。画面設計 SC-01）
export function summarizeConditions(
  conditions: ShopSearchConditions,
  masters: ShopMasters,
): string {
  const areaNames = conditions.areaCodes
    .map((code) => nameOf(masters.areas, code))
    .filter((name) => name !== undefined);
  const budgetName = nameOf(masters.budgets, conditions.budgetCode);

  return [
    areaNames.join("・"),
    conditions.keyword,
    nameOf(masters.genres, conditions.genreCode),
    budgetName ? `予算${budgetName}` : undefined,
    conditions.nonSmoking ? "禁煙席あり" : undefined,
    conditions.lunch ? "ランチあり" : undefined,
    conditions.course ? "コースあり" : undefined,
  ]
    .filter((part) => part)
    .join("／");
}
