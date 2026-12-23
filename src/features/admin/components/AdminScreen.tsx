import Link from "next/link";
import { ShopsLoadError } from "@/features/poll/components/ShopsLoadError";
import type { AdminPoll } from "../queries";
import { AdminFeedbackMessage } from "./AdminFeedbackMessage";
import { AdminFeedbackProvider } from "./AdminFeedbackProvider";
import { AdminSummary } from "./AdminSummary";
import { DecisionSection } from "./DecisionSection";
import { DecideShopButton } from "./DecideShopButton";
import { ReceptionSection } from "./ReceptionSection";
import { RespondentNames } from "./RespondentNames";
import { ShareSection } from "./ShareSection";
import { ShopTallyList } from "./ShopTallyList";
import { TimeBandTally } from "./TimeBandTally";

type Props = {
  // 締切・再開・決定の Server Action に渡す（URLに含まれる値で、画面に新たな秘密は増えない）
  adminToken: string;
  poll: AdminPoll;
};

// SC-04 管理（幹事用）
export function AdminScreen({ adminToken, poll }: Props) {
  const hasAnswers = poll.answerCount > 0;
  const decidedTally = poll.shopTallies.find(
    (tally) => tally.shopId === poll.decidedShopId,
  );
  // 決定後は告知・予約が主になるため、参加者への共有は折りたたむ（SC-04c）
  const shareSection = decidedTally ? (
    <details className="rounded-md border p-3">
      <summary className="cursor-pointer font-bold">
        参加者に共有（参加者用URL・依頼文）
      </summary>
      <div className="mt-3">
        <ShareSection poll={poll} />
      </div>
    </details>
  ) : (
    <ShareSection poll={poll} />
  );

  return (
    <AdminFeedbackProvider>
      <div className="space-y-6">
        <p
          role="note"
          className="rounded-md border border-destructive p-2 text-center text-sm font-bold text-destructive"
        >
          幹事用ページ（他の人に送らないでください）
        </p>
        <AdminFeedbackMessage />
        <AdminSummary poll={poll} />
        {poll.shops ? null : <ShopsLoadError />}
        {decidedTally ? (
          <DecisionSection title={poll.title} card={decidedTally.card} />
        ) : null}

        {hasAnswers ? (
          <>
            {poll.hasLunchOnlyAndDinnerOnly ? (
              <p role="status" className="rounded-md border p-3 text-sm">
                昼しか行けない人と夜しか行けない人がいます。どちらかの時間帯では全員がそろいません
              </p>
            ) : null}
            <section aria-labelledby="shop-tally-heading" className="space-y-3">
              <h2 id="shop-tally-heading" className="font-bold">
                お店ごとの集計（票数順）
              </h2>
              {/* 判定は注意喚起であり確定情報ではない（SP7・要件9.3） */}
              <p className="text-xs text-muted-foreground">
                ※営業時間からの判定は目安です
              </p>
              {/* 店舗写真を表示する画面に必要な表記（tech-stack.md T1・SP9） */}
              <p className="text-xs text-muted-foreground">
                画像提供：ホットペッパー グルメ
              </p>
              <ShopTallyList
                tallies={poll.shopTallies}
                renderAction={(tally) =>
                  // 決定済みの店は決め直しの対象にしない
                  tally.shopId === poll.decidedShopId ? null : (
                    <DecideShopButton
                      adminToken={adminToken}
                      tally={tally}
                      isDecided={poll.decidedShopId !== null}
                    />
                  )
                }
              />
            </section>
            <section aria-labelledby="time-band-heading" className="space-y-3">
              <h2 id="time-band-heading" className="font-bold">
                時間帯の集計
              </h2>
              <TimeBandTally counts={poll.timeBandCounts} />
            </section>
            <section
              aria-labelledby="respondents-heading"
              className="space-y-3"
            >
              <h2 id="respondents-heading" className="font-bold">
                回答した人（名前のみ）
              </h2>
              <RespondentNames names={poll.respondentNames} />
            </section>
            {shareSection}
          </>
        ) : (
          <>
            <p
              role="status"
              className="rounded-md border p-3 text-sm font-bold"
            >
              まだ回答がありません。参加者用URLを共有しましょう
            </p>
            {shareSection}
          </>
        )}

        <ReceptionSection adminToken={adminToken} state={poll.state} />

        {decidedTally ? null : (
          <Link
            href={`/p/${poll.pollId}`}
            className="block rounded-md border p-3 text-sm font-medium"
          >
            自分も投票する ›
          </Link>
        )}
      </div>
    </AdminFeedbackProvider>
  );
}
