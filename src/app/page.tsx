import { Suspense } from "react";
import { CandidateBar } from "@/features/candidates/components/CandidateBar";
import { CandidateToggle } from "@/features/candidates/components/CandidateToggle";
import { RecentPollsLoader } from "@/features/poll-create/components/RecentPollsLoader";
import { SearchFormLoader } from "@/features/search/components/SearchFormLoader";
import { SearchFormSkeleton } from "@/features/search/components/SearchFormSkeleton";

// SC-01 検索・結果（トップ）。検索（search）と候補の選択（candidates）は機能どうしで参照せず、ここで組み合わせる
export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-md space-y-4 p-4">
      {/* 画面設計どおり見出しは表示せず、読み上げ用にのみ置く */}
      <h1 className="sr-only">お店を探す</h1>
      <p className="text-sm">
        条件を選んで候補を選ぶだけで、LINEで送れる投票ページが作れます
      </p>
      {/* Cookie を読むためリクエスト時に描画する。補助的な一覧なので読み込み中は何も出さない */}
      <Suspense fallback={null}>
        <RecentPollsLoader />
      </Suspense>
      <Suspense fallback={<SearchFormSkeleton />}>
        <SearchFormLoader cardAction={CandidateToggle} />
      </Suspense>
      <CandidateBar />
    </main>
  );
}
