import { Skeleton } from "@/components/ui/skeleton";

// 検索中の結果欄に出すカード型の仮表示（SP9）
export function ResultsSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="検索中">
      {[0, 1, 2].map((index) => (
        <div key={index} className="flex gap-3 rounded-lg border p-3">
          <Skeleton className="size-21 shrink-0" />
          <div className="w-full space-y-2">
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}
