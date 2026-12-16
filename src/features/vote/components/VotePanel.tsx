"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ShopCardSkeleton } from "@/features/shop/components/ShopCardSkeleton";
import type { CandidateShop } from "@/features/shop/domain/candidateShop";
import { useVoteDraft } from "../hooks/useVoteDraft";
import type { OwnAnswer as OwnAnswerData } from "../queries";
import { CandidateShopList } from "./CandidateShopList";
import { ChangeVoteForm } from "./ChangeVoteForm";
import { OwnAnswer } from "./OwnAnswer";
import { VoteForm } from "./VoteForm";

type Props = {
  pollId: string;
  shops: CandidateShop[];
  // このブラウザでの本人の回答。未回答・別のブラウザでは null（AC6-3・AC6-4）
  answer: OwnAnswerData | null;
  isLimitReached: boolean;
};

// SC-05 受付中の入力部分。投票後の再取得でもこの部品の状態（「投票しました」）が残るよう、未回答・回答済みを1か所で切り替える
export function VotePanel({ pollId, shops, answer, isLimitReached }: Props) {
  const router = useRouter();
  const stored = useVoteDraft(pollId);
  const [isVoted, setIsVoted] = useState(false);
  const [isChanging, setIsChanging] = useState(false);

  function handleVoted() {
    setIsVoted(true);
    setIsChanging(false);
    window.scrollTo({ top: 0 });
    // 回答人数と自分の回答を最新にする
    router.refresh();
  }

  const votedMessage = isVoted ? (
    <p role="status" className="rounded-md border p-3 font-bold">
      投票しました
    </p>
  ) : null;

  if (answer && isChanging) {
    return (
      <ChangeVoteForm
        pollId={pollId}
        shops={shops}
        answer={answer}
        onChanged={handleVoted}
      />
    );
  }

  if (answer) {
    return (
      <>
        {votedMessage}
        <OwnAnswer
          label="投票済み"
          answer={answer}
          shops={shops}
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setIsVoted(false);
                setIsChanging(true);
              }}
            >
              変更する
            </Button>
          }
        />
        <CandidateShopList shops={shops} />
      </>
    );
  }

  // 投票直後、自分の回答を再取得するまでの間
  if (isVoted) return votedMessage;

  // 上限に達した投票では新規回答を受け付けない（変更は可能。SP6・AC6-8）
  if (isLimitReached) {
    return (
      <>
        <p role="status" className="rounded-md border p-3 text-sm font-bold">
          回答数の上限に達しました。幹事に連絡してください
        </p>
        <CandidateShopList shops={shops} />
      </>
    );
  }

  if (!stored.isLoaded) {
    return <ShopCardSkeleton label="入力内容を読み込み中" />;
  }
  return (
    <VoteForm
      pollId={pollId}
      shops={shops}
      draft={stored.draft}
      onVoted={handleVoted}
    />
  );
}
