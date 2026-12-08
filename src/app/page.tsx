import { Suspense } from "react";
import { SearchFormLoader } from "@/features/search/components/SearchFormLoader";
import { SearchFormSkeleton } from "@/features/search/components/SearchFormSkeleton";

// SC-01 検索・結果（トップ）。結果一覧・候補バーは #10・#11 で追加する
export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-md space-y-4 p-4">
      {/* 画面設計どおり見出しは表示せず、読み上げ用にのみ置く */}
      <h1 className="sr-only">お店を探す</h1>
      <p className="text-sm">
        条件を選んで候補を選ぶだけで、LINEで送れる投票ページが作れます
      </p>
      <Suspense fallback={<SearchFormSkeleton />}>
        <SearchFormLoader />
      </Suspense>
    </main>
  );
}
