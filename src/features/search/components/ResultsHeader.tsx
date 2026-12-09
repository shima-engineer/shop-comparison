import { VacancyNotice } from "@/features/shop/components/VacancyNotice";
import { Label } from "@/components/ui/label";
import { resultCountText, sortNoteText } from "../domain/resultHeaderText";
import {
  sortOrderLabels,
  sortOrders,
  type SortOrder,
} from "../domain/sortShops";

type Props = {
  total: number;
  fetchedCount: number;
  sortOrder: SortOrder;
  onSortChange: (order: SortOrder) => void;
};

const isSortOrder = (value: string): value is SortOrder =>
  sortOrders.some((order) => order === value);

export function ResultsHeader({
  total,
  fetchedCount,
  sortOrder,
  onSortChange,
}: Props) {
  const note = sortNoteText(sortOrder, total, fetchedCount);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-bold" role="status">
          {resultCountText(total, fetchedCount)}
        </p>
        <div className="flex items-center gap-1">
          <Label htmlFor="sortOrder" className="sr-only">
            並び順
          </Label>
          <select
            id="sortOrder"
            className="h-9 rounded-md border bg-background px-2 text-sm"
            value={sortOrder}
            onChange={(event) => {
              if (isSortOrder(event.target.value))
                onSortChange(event.target.value);
            }}
          >
            {sortOrders.map((order) => (
              <option key={order} value={order}>
                {sortOrderLabels[order]}
              </option>
            ))}
          </select>
        </div>
      </div>
      {note ? <p className="text-xs text-muted-foreground">{note}</p> : null}
      <VacancyNotice scope="list" />
      {/* 店舗写真を表示する画面に必要な表記（tech-stack.md T1・SP9） */}
      <p className="text-xs text-muted-foreground">
        画像提供：ホットペッパー グルメ
      </p>
    </div>
  );
}
