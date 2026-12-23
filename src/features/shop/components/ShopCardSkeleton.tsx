import { Skeleton } from "@/components/ui/skeleton";

type Props = {
  // 読み上げ用の状態（例:「検索中」「お店の情報を読み込み中」）
  label: string;
  count?: number;
};

// 店舗カードの取得中に出すカード型の仮表示（SP9）
export function ShopCardSkeleton({ label, count = 3 }: Props) {
  return (
    <div
      role="status"
      className="space-y-3"
      aria-busy="true"
      aria-label={label}
    >
      {Array.from({ length: count }, (_, index) => (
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
