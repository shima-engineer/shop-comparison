import Link from "next/link";
import { ShopsLoadError } from "@/features/poll/components/ShopsLoadError";
import type { AdminPoll } from "../queries";
import { AdminSummary } from "./AdminSummary";
import { RespondentNames } from "./RespondentNames";
import { ShareSection } from "./ShareSection";
import { ShopTallyList } from "./ShopTallyList";
import { TimeBandTally } from "./TimeBandTally";

type Props = {
  poll: AdminPoll;
};

// SC-04 管理（幹事用）。締切・再開・決定は #19、決定後の表示は #20 で追加する
export function AdminScreen({ poll }: Props) {
  const hasAnswers = poll.answerCount > 0;

  return (
    <div className="space-y-6">
      <p
        role="note"
        className="rounded-md bg-destructive/10 p-2 text-center text-sm font-bold text-destructive"
      >
        幹事用ページ（他の人に送らないでください）
      </p>
      <AdminSummary poll={poll} />
      {poll.shops ? null : <ShopsLoadError />}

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
            <ShopTallyList tallies={poll.shopTallies} />
          </section>
          <section aria-labelledby="time-band-heading" className="space-y-3">
            <h2 id="time-band-heading" className="font-bold">
              時間帯の集計
            </h2>
            <TimeBandTally counts={poll.timeBandCounts} />
          </section>
          <section aria-labelledby="respondents-heading" className="space-y-3">
            <h2 id="respondents-heading" className="font-bold">
              回答した人（名前のみ）
            </h2>
            <RespondentNames names={poll.respondentNames} />
          </section>
          <ShareSection poll={poll} />
        </>
      ) : (
        <>
          <p role="status" className="rounded-md border p-3 text-sm font-bold">
            まだ回答がありません。参加者用URLを共有しましょう
          </p>
          <ShareSection poll={poll} />
        </>
      )}

      <Link
        href={`/p/${poll.pollId}`}
        className="block rounded-md border p-3 text-sm font-medium"
      >
        自分も投票する ›
      </Link>
    </div>
  );
}
