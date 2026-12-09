import type { Metadata } from "next";
import Link from "next/link";
import { CandidateReview } from "@/features/candidates/components/CandidateReview";

export const metadata: Metadata = {
  title: "候補の確認｜お店決め（仮称）",
};

// SC-02 候補確認・投票ページ作成。投票ページの設定と作成ボタンは #13 で追加する
export default function NewPollPage() {
  return (
    <main className="mx-auto w-full max-w-md space-y-4 p-4">
      <Link href="/" className="text-sm underline">
        ← 検索に戻る
      </Link>
      <CandidateReview />
    </main>
  );
}
