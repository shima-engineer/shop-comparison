"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { ErrorMessage } from "@/components/feedback/ErrorMessage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createPoll } from "../actions";
import { markPollCreated } from "../hooks/useCreatedPollMarker";
import {
  defaultPollSettings,
  pollSettingsSchema,
  TITLE_MAX_LENGTH,
  type PollSettings,
  type PollSettingsInput,
} from "../schema";

const NETWORK_ERROR_MESSAGE =
  "通信できませんでした。電波の良い場所で再試行してください";

type Props = {
  // 選んだ順の店舗ID（ブラウザに保存した候補）
  shopIds: string[];
};

// SC-02 の「投票ページの設定」と「投票ページを作る」（SP4）
export function PollCreateForm({ shopIds }: Props) {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // 作成後、作成完了画面へ移るまでボタンを押せないままにする
  const [isCreated, setIsCreated] = useState(false);
  // ボタンの無効化が反映される前の連打でも、作成を1回だけにする（AC4-6）
  const isCreatingRef = useRef(false);
  const {
    register,
    handleSubmit,
    setError,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<PollSettingsInput, unknown, PollSettings>({
    resolver: zodResolver(pollSettingsSchema),
    defaultValues: defaultPollSettings,
  });
  const hasEnoughCandidates = shopIds.length >= 2;

  async function create() {
    if (isCreatingRef.current) return;
    isCreatingRef.current = true;
    setErrorMessage(null);
    try {
      // 変換前の入力値を送り、サーバー側で同じスキーマで再検証する
      const response = await createPoll({ ...getValues(), shopIds });
      if (!response.ok) {
        for (const field of ["title", "expectedParticipants"] as const) {
          const message = response.error.fieldErrors?.[field]?.[0];
          if (message) setError(field, { message });
        }
        setErrorMessage(response.error.message);
        isCreatingRef.current = false;
        return;
      }
      // 作成したタブだけで作成完了画面を表示するための目印。候補の選択は作成完了画面で破棄する（SP4 処理3）
      markPollCreated(response.data.pollId);
      setIsCreated(true);
      // 戻る操作で作成画面に戻らないよう、履歴を置き換えて移動する（二重作成防止。画面設計 2章）
      router.replace(`/p/${response.data.pollId}`);
    } catch {
      setErrorMessage(NETWORK_ERROR_MESSAGE);
      isCreatingRef.current = false;
    }
  }

  // ref を読む関数は描画中に handleSubmit へ渡さず、操作のときに組み立てる
  const submit = () => handleSubmit(create)();

  return (
    <form
      onSubmit={(event) => void handleSubmit(create)(event)}
      noValidate
      className="space-y-4"
    >
      <h2 className="font-bold">投票ページの設定</h2>
      <div className="space-y-1">
        <Label htmlFor="title">
          タイトル
          <span className="text-xs font-normal text-muted-foreground">
            任意
          </span>
        </Label>
        <Input
          id="title"
          placeholder="例: 12/5 同期ごはん"
          maxLength={TITLE_MAX_LENGTH}
          aria-invalid={errors.title ? true : undefined}
          {...register("title")}
        />
        {errors.title ? (
          <p role="alert" className="text-sm text-destructive">
            {errors.title.message}
          </p>
        ) : null}
      </div>
      <div className="space-y-1">
        <Label htmlFor="expectedParticipants">
          参加予定人数
          <span className="text-xs font-normal text-muted-foreground">
            任意
          </span>
        </Label>
        <div className="flex items-center gap-2">
          <Input
            id="expectedParticipants"
            // 「2.5」などを入力できてもエラーで知らせるため、type="number" ではなく数字キーボードの text にする
            inputMode="numeric"
            className="w-24"
            aria-invalid={errors.expectedParticipants ? true : undefined}
            {...register("expectedParticipants")}
          />
          <span className="text-sm">人</span>
        </div>
        {errors.expectedParticipants ? (
          <p role="alert" className="text-sm text-destructive">
            {errors.expectedParticipants.message}
          </p>
        ) : null}
      </div>

      {errorMessage ? (
        <ErrorMessage message={errorMessage} onRetry={() => void submit()} />
      ) : null}

      <div className="sticky bottom-0 -mx-4 border-t bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <Button
          type="submit"
          className="w-full"
          disabled={!hasEnoughCandidates || isSubmitting || isCreated}
        >
          {isSubmitting || isCreated ? "作成中…" : "投票ページを作る"}
        </Button>
      </div>
    </form>
  );
}
