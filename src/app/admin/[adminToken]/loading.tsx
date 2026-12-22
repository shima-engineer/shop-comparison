import { ShopCardSkeleton } from "@/features/shop/components/ShopCardSkeleton";

// 集計・店舗情報の取得中（SC-04 ローディング）
export default function AdminLoading() {
  return (
    <main className="mx-auto w-full max-w-md space-y-4 p-4">
      <ShopCardSkeleton label="集計を読み込み中" />
    </main>
  );
}
