import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ClearCandidatesOnMount } from "@/features/candidates/components/ClearCandidatesOnMount";
import { getParticipantPoll } from "@/features/poll/queries";
import { CreatedPollGate } from "@/features/poll-create/components/CreatedPollGate";
import { CreatedPollScreen } from "@/features/poll-create/components/CreatedPollScreen";
import { VoteScreen } from "@/features/vote/components/VoteScreen";
import { getOwnAnswer } from "@/features/vote/queries";

const OG_IMAGES = [{ url: "/opengraph-image.png", width: 1200, height: 630 }];

const NO_INDEX = { index: false, follow: false };

// LINEのプレビュー用（SP9）。店舗写真・店舗情報は使わない
export async function generateMetadata({
  params,
}: PageProps<"/p/[pollId]">): Promise<Metadata> {
  const { pollId } = await params;
  const poll = await getParticipantPoll(pollId);
  if (!poll) return { robots: NO_INDEX };

  const title = `${poll.title}｜お店の投票`;
  const description = `候補${poll.shopIds.length}店から行きたいお店を選んでください（ログイン不要）`;
  return {
    title,
    description,
    // 子のページで openGraph を指定すると共通画像が引き継がれないため、サービス共通画像（src/app/opengraph-image.png）を明示する（SP9）
    openGraph: { title, description, images: OG_IMAGES },
    robots: NO_INDEX,
  };
}

// /p/[pollId] 参加者用URL。作成したタブでは作成完了画面（SC-03）、それ以外では投票画面（SC-05）。
// 作成（poll-create）・投票（vote）・候補（candidates）は機能どうしで参照せず、ここで組み合わせる
export default async function PollPage({ params }: PageProps<"/p/[pollId]">) {
  const { pollId } = await params;
  const [poll, answer] = await Promise.all([
    getParticipantPoll(pollId),
    getOwnAnswer(pollId),
  ]);
  if (!poll) notFound();

  return (
    <main className="mx-auto w-full max-w-md space-y-4 p-4">
      <CreatedPollGate
        pollId={poll.pollId}
        created={
          <CreatedPollScreen poll={poll}>
            <ClearCandidatesOnMount />
          </CreatedPollScreen>
        }
        fallback={<VoteScreen poll={poll} answer={answer} />}
      />
    </main>
  );
}
