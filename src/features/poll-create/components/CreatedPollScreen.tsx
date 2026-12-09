import type { ReactNode } from "react";
import { ShareTextBox } from "@/features/share/components/ShareTextBox";
import { AdminUrlSection } from "./AdminUrlSection";

type Props = {
  pollId: string;
  title: string;
  invitationText: string;
  // 表示したときに合わせて行う処理（候補の選択の破棄など。機能をまたぐためページから差し込む）
  children?: ReactNode;
};

// SC-03 作成完了・共有（SP4・SP5）
export function CreatedPollScreen({
  pollId,
  title,
  invitationText,
  children,
}: Props) {
  return (
    <div className="space-y-6">
      {children}
      <h1 className="text-lg font-bold">投票ページができました</h1>
      <section aria-labelledby="invitation-heading" className="space-y-3">
        <h2 id="invitation-heading" className="font-bold">
          ① 参加者にLINEで送る
        </h2>
        <ShareTextBox label="投票の依頼文" initialText={invitationText} />
      </section>
      <AdminUrlSection pollId={pollId} title={title} />
    </div>
  );
}
