import { Button } from "@/components/ui/button";

type Props = {
  summary: string;
  onEdit: () => void;
};

// 検索後に折りたたんだ検索条件（画面設計 SC-01）
export function SearchSummary({ summary, onEdit }: Props) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-md border p-3">
      <p className="min-w-0 text-sm">
        <span className="sr-only">検索条件: </span>
        {summary}
      </p>
      <Button type="button" variant="outline" size="sm" onClick={onEdit}>
        条件を変更
      </Button>
    </div>
  );
}
