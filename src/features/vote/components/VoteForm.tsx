"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { ErrorMessage } from "@/components/feedback/ErrorMessage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ShopCard } from "@/features/shop/components/ShopCard";
import { UnavailableShopCard } from "@/features/shop/components/UnavailableShopCard";
import { VacancyNotice } from "@/features/shop/components/VacancyNotice";
import type { CandidateShop } from "@/features/shop/domain/candidateShop";
import { submitVote } from "../actions";
import { timeBandLabels, timeBands } from "../domain/timeBands";
import {
  NICKNAME_MAX_LENGTH,
  voteFormSchema,
  type VoteFormInput,
  type VoteFormValues,
} from "../schema";
import { UNAVAILABLE_SHOP_MESSAGE } from "./CandidateShopList";

const NETWORK_ERROR_MESSAGE =
  "通信できませんでした。電波の良い場所で再試行してください";

type Props = {
  pollId: string;
  shops: CandidateShop[];
};

// SC-05 ①時間帯 ②行きたいお店 ③ニックネーム と「投票する」（SP6）
export function VoteForm({ pollId, shops }: Props) {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isVoted, setIsVoted] = useState(false);
  // ボタンの無効化が反映される前の連打でも、投票を1回だけにする
  const isSendingRef = useRef(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<VoteFormInput, unknown, VoteFormValues>({
    resolver: zodResolver(voteFormSchema),
  });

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
      setIsVoted(true);
      window.scrollTo({ top: 0 });
      // 回答人数を最新にする
      router.refresh();
    } catch {
      setErrorMessage(NETWORK_ERROR_MESSAGE);
      isSendingRef.current = false;
    }
  }

  // ref を読む関数は描画中に handleSubmit へ渡さず、操作のときに組み立てる
  const submit = () => handleSubmit(send)();

  // TODO(#17) 自分の回答と「変更する」を表示する
  if (isVoted) {
    return (
      <p role="status" className="rounded-md border p-3 font-bold">
        投票しました
      </p>
    );
  }

  return (
    <form
      onSubmit={(event) => void handleSubmit(send)(event)}
      noValidate
      className="space-y-6"
    >
      <fieldset className="space-y-2">
        <legend className="font-bold">① 行ける時間帯は？</legend>
        <div className="grid gap-2">
          {timeBands.map((timeBand) => (
            <label
              key={timeBand}
              className="flex items-center gap-2 rounded-md border p-3 text-sm has-checked:border-primary has-checked:bg-muted"
            >
              <input type="radio" value={timeBand} {...register("timeBand")} />
              {timeBandLabels[timeBand]}
            </label>
          ))}
        </div>
        {errors.timeBand ? (
          <p role="alert" className="text-sm text-destructive">
            {errors.timeBand.message}
          </p>
        ) : null}
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="font-bold">② 行きたいお店を1つ選ぶ</legend>
        <VacancyNotice scope="list" />
        {/* 店舗写真を表示する画面に必要な表記（tech-stack.md T1・SP9） */}
        <p className="text-xs text-muted-foreground">
          画像提供：ホットペッパー グルメ
        </p>
        {errors.shopId ? (
          <p role="alert" className="text-sm text-destructive">
            {errors.shopId.message}
          </p>
        ) : null}
        <ul className="space-y-3">
          {shops.map((shop) => {
            const choice = (
              <label className="flex items-center justify-center gap-2 rounded-md border p-3 text-sm font-medium has-checked:border-primary has-checked:bg-muted">
                <input
                  type="radio"
                  value={shop.shopId}
                  {...register("shopId")}
                />
                このお店に投票
              </label>
            );
            return (
              <li key={shop.shopId}>
                {/* 取得できない店舗も選択は可能（SP6） */}
                {shop.status === "available" ? (
                  <ShopCard shop={shop.card}>{choice}</ShopCard>
                ) : (
                  <UnavailableShopCard message={UNAVAILABLE_SHOP_MESSAGE}>
                    {choice}
                  </UnavailableShopCard>
                )}
              </li>
            );
          })}
        </ul>
      </fieldset>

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
