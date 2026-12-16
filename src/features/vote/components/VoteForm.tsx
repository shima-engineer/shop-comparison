"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { ErrorMessage } from "@/components/feedback/ErrorMessage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CandidateShop } from "@/features/shop/domain/candidateShop";
import { submitVote } from "../actions";
import { clearVoteDraft, saveVoteDraft } from "../hooks/useVoteDraft";
import {
  NICKNAME_MAX_LENGTH,
  voteFormSchema,
  type VoteFormInput,
  type VoteDraft,
  type VoteFormValues,
} from "../schema";
import { ShopChoiceFieldset } from "./ShopChoiceFieldset";
import { TimeBandFieldset } from "./TimeBandFieldset";

const NETWORK_ERROR_MESSAGE =
  "通信できませんでした。電波の良い場所で再試行してください";

type Props = {
  pollId: string;
  shops: CandidateShop[];
  // 外部リンクから戻ったときなどに復元する入力途中の内容（SP6）
  draft: VoteDraft | null;
  onVoted: () => void;
};

// SC-05 ①時間帯 ②行きたいお店 ③ニックネーム と「投票する」（SP6）
export function VoteForm({ pollId, shops, draft, onVoted }: Props) {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // ボタンの無効化が反映される前の連打でも、投票を1回だけにする
  const isSendingRef = useRef(false);
  const {
    register,
    handleSubmit,
    setError,
    subscribe,
    formState: { errors, isSubmitting },
  } = useForm<VoteFormInput, unknown, VoteFormValues>({
    resolver: zodResolver(voteFormSchema),
    defaultValues: draft ?? undefined,
  });

  useEffect(
    () =>
      subscribe({
        formState: { values: true },
        callback: ({ values }) => saveVoteDraft(pollId, values),
      }),
    [subscribe, pollId],
  );

  async function send(values: VoteFormValues) {
    if (isSendingRef.current) return;
    isSendingRef.current = true;
    setErrorMessage(null);
    try {
      const response = await submitVote({ ...values, pollId });
      if (!response.ok) {
        isSendingRef.current = false;
        const nicknameError = response.error.fieldErrors?.nickname?.[0];
        const shopError = response.error.fieldErrors?.shopId?.[0];
        if (nicknameError) {
          setError(
            "nickname",
            { message: nicknameError },
            { shouldFocus: true },
          );
          return;
        }
        if (shopError) setError("shopId", { message: shopError });
        setErrorMessage(response.error.message);
        // 締切・上限・期限切れは、最新の状態の画面に切り替える
        if (
          ["CLOSED", "LIMIT_REACHED", "NOT_FOUND"].includes(response.error.code)
        ) {
          router.refresh();
        }
        return;
      }
      clearVoteDraft(pollId);
      onVoted();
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

      <div className="space-y-2">
        <label htmlFor="nickname" className="block font-bold">
          ③ ニックネーム
        </label>
        <Input
          id="nickname"
          placeholder={`例: たろう（${NICKNAME_MAX_LENGTH}文字まで）`}
          autoComplete="nickname"
          aria-invalid={errors.nickname ? true : undefined}
          aria-describedby="nickname-note"
          {...register("nickname")}
        />
        {errors.nickname ? (
          <p role="alert" className="text-sm text-destructive">
            {errors.nickname.message}
          </p>
        ) : null}
        <p id="nickname-note" className="text-xs text-muted-foreground">
          名前は幹事にだけ表示されます。誰がどのお店を選んだかは、幹事を含め誰にも表示されません
        </p>
      </div>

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
