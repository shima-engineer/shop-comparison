import { ShopCardSkeleton } from "@/features/shop/components/ShopCardSkeleton";

// 投票ページ・店舗情報の取得中（SC-05 ローディング）
export default function PollLoading() {
  return (
    <main className="mx-auto w-full max-w-md space-y-4 p-4">
      <ShopCardSkeleton label="投票ページを読み込み中" />
    </main>
  );
}
