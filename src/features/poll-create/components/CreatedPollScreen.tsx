import type { ReactNode } from "react";
import { ShopsLoadError } from "@/features/poll/components/ShopsLoadError";
import type { ParticipantPoll } from "@/features/poll/queries";
import { ShareTextBox } from "@/features/share/components/ShareTextBox";
import { buildInvitationText } from "@/features/share/domain/invitationText";
import { AdminUrlSection } from "./AdminUrlSection";

type Props = {
  poll: ParticipantPoll;
  // 表示したときに合わせて行う処理（候補の選択の破棄など。機能をまたぐためページから差し込む）
  children?: ReactNode;
};

// SC-03 作成完了・共有（SP4・SP5）
export function CreatedPollScreen({ poll, children }: Props) {
  return (
    <div className="space-y-6">
      {children}
      <h1 className="text-lg font-bold">投票ページができました</h1>
      <section aria-labelledby="invitation-heading" className="space-y-3">
        <h2 id="invitation-heading" className="font-bold">
          ① 参加者にLINEで送る
        </h2>
        {poll.shops ? (
          <ShareTextBox
            label="投票の依頼文"
            initialText={buildInvitationText({
              title: poll.title,
              // 掲載終了などで取得できない店舗は依頼文に含めない。並びは候補の順を保つ
              shops: poll.shops.flatMap((shop) =>
                shop.status === "available" ? [shop.card] : [],
              ),
              pollUrl: poll.pollUrl,
            })}
          />
        ) : (
          <ShopsLoadError />
        )}
      </section>
      <AdminUrlSection pollId={poll.pollId} title={poll.title} />
    </div>
  );
}
