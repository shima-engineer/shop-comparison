import { ShopsLoadError } from "@/features/poll/components/ShopsLoadError";
import { MAX_ANSWERS } from "@/features/poll/domain/pollState";
import type { ParticipantPoll } from "@/features/poll/queries";
import type { OwnAnswer as OwnAnswerData } from "../queries";
import { CandidateShopList } from "./CandidateShopList";
import { OwnAnswer } from "./OwnAnswer";
import { PollSummary } from "./PollSummary";
import { VotePanel } from "./VotePanel";

type Props = {
  poll: ParticipantPoll;
  // このブラウザでの本人の回答（未回答なら null）
  answer: OwnAnswerData | null;
};

// SC-05 投票（参加者）。票数・他の回答者名は表示しない（SP6・AC6-5）
export function VoteScreen({ poll, answer }: Props) {
  // 店舗情報が表示できるまで投票できない（店名も保存していないため。SP6）
  if (poll.state === "open" && poll.shops) {
    return (
      <div className="space-y-4">
        <PollSummary poll={poll} />
        <VotePanel
          pollId={poll.pollId}
          shops={poll.shops}
          answer={answer}
          isLimitReached={poll.answerCount >= MAX_ANSWERS}
        />
      </div>
    );
  }

  const decidedShop =
    poll.state === "decided"
      ? poll.shops?.filter((shop) => shop.shopId === poll.decidedShopId)
      : undefined;
  const shops = decidedShop ?? poll.shops;

  return (
    <div className="space-y-4">
      <PollSummary poll={poll} />
      {poll.state === "closed" ? (
        <>
          <p role="status" className="rounded-md border p-3 text-sm font-bold">
            受付は締め切られました
          </p>
          {answer ? (
            <OwnAnswer
              label="あなたの回答"
              answer={answer}
              shops={poll.shops}
            />
          ) : null}
        </>
      ) : null}
      <section aria-labelledby="candidates-heading" className="space-y-3">
        <h2 id="candidates-heading" className="font-bold">
          {/* 決定後は決定店のみを表示し、他の候補は表示しない（AC6-7） */}
          {poll.state === "decided" ? "このお店に決まりました" : "候補のお店"}
        </h2>
        {shops ? <CandidateShopList shops={shops} /> : <ShopsLoadError />}
      </section>
    </div>
  );
}
