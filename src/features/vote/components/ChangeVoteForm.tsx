"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { ErrorMessage } from "@/components/feedback/ErrorMessage";
import { Button } from "@/components/ui/button";
import type { CandidateShop } from "@/features/shop/domain/candidateShop";
import { updateVote } from "../actions";
import type { OwnAnswer } from "../queries";
import {
  changeVoteFormSchema,
  type ChangeVoteFormInput,
  type ChangeVoteFormValues,
} from "../schema";
import { ShopChoiceFieldset } from "./ShopChoiceFieldset";
import { TimeBandFieldset } from "./TimeBandFieldset";

const NETWORK_ERROR_MESSAGE =
  "通信できませんでした。電波の良い場所で再試行してください";

type Props = {
  pollId: string;
  shops: CandidateShop[];
  answer: OwnAnswer;
  onChanged: () => void;
};

// SC-05「変更する」: ①時間帯 ②行きたいお店 を現在の回答入りで表示する。ニックネームは変更できない（SP6）
export function ChangeVoteForm({ pollId, shops, answer, onChanged }: Props) {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // ボタンの無効化が反映される前の連打でも、変更を1回だけにする
  const isSendingRef = useRef(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ChangeVoteFormInput, unknown, ChangeVoteFormValues>({
    resolver: zodResolver(changeVoteFormSchema),
    defaultValues: { timeBand: answer.timeBand, shopId: answer.shopId },
  });

  async function send(values: ChangeVoteFormValues) {
    if (isSendingRef.current) return;
    isSendingRef.current = true;
    setErrorMessage(null);
    try {
      const response = await updateVote({ ...values, pollId });
      if (!response.ok) {
        isSendingRef.current = false;
        const shopError = response.error.fieldErrors?.shopId?.[0];
        if (shopError) setError("shopId", { message: shopError });
        setErrorMessage(response.error.message);
        // 締切・期限切れ・回答が見つからないときは、最新の状態の画面に切り替える
        if (["CLOSED", "NOT_FOUND"].includes(response.error.code)) {
          router.refresh();
        }
        return;
      }
      onChanged();
    } catch {
      setErrorMessage(NETWORK_ERROR_MESSAGE);
      isSendingRef.current = false;
    }
  }

  // ref を読む関数は描画中に handleSubmit へ渡さず、操作のときに組み立てる
  const submit = () => handleSubmit(send)();

  return (
    <form
      onSubmit={(event) => void handleSubmit(send)(event)}
      noValidate
      className="space-y-6"
    >
      <TimeBandFieldset
        registration={register("timeBand")}
        error={errors.timeBand?.message}
      />

      <ShopChoiceFieldset
        shops={shops}
        registration={register("shopId")}
        error={errors.shopId?.message}
      />

      {errorMessage ? (
        <ErrorMessage message={errorMessage} onRetry={() => void submit()} />
      ) : null}

      <div className="sticky bottom-0 -mx-4 border-t bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? "送信中…" : "投票する"}
        </Button>
      </div>
    </form>
  );
}
