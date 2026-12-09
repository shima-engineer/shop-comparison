import type { Metadata } from "next";
import { Suspense } from "react";
import { ClearCandidatesOnMount } from "@/features/candidates/components/ClearCandidatesOnMount";
import { CreatedPoll } from "@/features/poll-create/components/CreatedPoll";

export const metadata: Metadata = {
  title: "お店の投票｜お店決め（仮称）",
  robots: { index: false, follow: false },
};

// /p/[pollId] 参加者用URL。作成（poll-create）と候補（candidates）は機能どうしで参照せず、ここで組み合わせる
export default function PollPage({ params }: PageProps<"/p/[pollId]">) {
  return (
    <main className="mx-auto w-full max-w-md space-y-4 p-4">
      <Suspense
        fallback={
          <p role="status" className="text-sm text-muted-foreground">
            読み込み中…
          </p>
        }
      >
        <CreatedPoll
          params={params}
          onCreatedScreen={<ClearCandidatesOnMount />}
        />
      </Suspense>
    </main>
  );
}
