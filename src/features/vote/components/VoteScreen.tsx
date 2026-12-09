import { ShopsLoadError } from "@/features/poll/components/ShopsLoadError";
import { MAX_ANSWERS } from "@/features/poll/domain/pollState";
import type { ParticipantPoll } from "@/features/poll/queries";
import { VacancyNotice } from "@/features/shop/components/VacancyNotice";
import { CandidateShopList } from "./CandidateShopList";
import { PollSummary } from "./PollSummary";
import { VoteForm } from "./VoteForm";

type Props = {
  poll: ParticipantPoll;
};

// SC-05 投票（参加者）。票数・他の回答者名は表示しない（SP6・AC6-5）
export function VoteScreen({ poll }: Props) {
  // 店舗情報が表示できるまで投票できない（店名も保存していないため。SP6）
  if (poll.state === "open" && poll.shops) {
    return (
      <div className="space-y-4">
        <PollSummary poll={poll} />
        {poll.answerCount >= MAX_ANSWERS ? (
          <>
            <p
              role="status"
              className="rounded-md border p-3 text-sm font-bold"
            >
              回答数の上限に達しました。幹事に連絡してください
            </p>
            <CandidateShopList shops={poll.shops} />
          </>
        ) : (
          <VoteForm pollId={poll.pollId} shops={poll.shops} />
        )}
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
        <p role="status" className="rounded-md border p-3 text-sm font-bold">
          受付は締め切られました
        </p>
      ) : null}
      <section aria-labelledby="candidates-heading" className="space-y-3">
        <h2 id="candidates-heading" className="font-bold">
          {/* 決定後は決定店のみを表示し、他の候補は表示しない（AC6-7） */}
          {poll.state === "decided" ? "このお店に決まりました" : "候補のお店"}
        </h2>
        {shops ? (
          <>
            <VacancyNotice scope="list" />
            {/* 店舗写真を表示する画面に必要な表記（tech-stack.md T1・SP9） */}
            <p className="text-xs text-muted-foreground">
              画像提供：ホットペッパー グルメ
            </p>
            <CandidateShopList shops={shops} />
          </>
        ) : (
          <ShopsLoadError />
        )}
      </section>
    </div>
  );
}
