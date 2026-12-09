import { Skeleton } from "@/components/ui/skeleton";

// マスタ取得中の仮表示（SP9）
export function SearchFormSkeleton() {
  return (
    <div
      className="space-y-4"
      aria-busy="true"
      aria-label="検索条件を読み込み中"
    >
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-10" />
        <Skeleton className="h-10" />
      </div>
      <Skeleton className="h-10 w-full" />
    </div>
  );
}
