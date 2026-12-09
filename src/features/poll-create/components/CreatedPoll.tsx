import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { getCreatedPoll } from "../queries";
import { CreatedPollGate } from "./CreatedPollGate";
import { CreatedPollScreen } from "./CreatedPollScreen";

type Props = {
  params: Promise<{ pollId: string }>;
  // 作成完了画面を表示したときに合わせて行う処理（ページから差し込む）
  onCreatedScreen?: ReactNode;
};

// 参加者用URL。作成したタブでは作成完了画面（SC-03）、それ以外では投票画面（SC-05）を表示する
export async function CreatedPoll({ params, onCreatedScreen }: Props) {
  const { pollId } = await params;
  const poll = await getCreatedPoll(pollId);
  if (!poll) notFound();

  return (
    <CreatedPollGate
      pollId={poll.pollId}
      created={
        <CreatedPollScreen
          pollId={poll.pollId}
          title={poll.title}
          invitationText={poll.invitationText}
        >
          {onCreatedScreen}
        </CreatedPollScreen>
      }
      // TODO(#15) 投票画面（SC-05）に置き換える
      fallback={
        <div className="space-y-2">
          <h1 className="text-lg font-bold">{poll.title}</h1>
          <p className="text-sm">投票画面は準備中です</p>
        </div>
      }
    />
  );
}
