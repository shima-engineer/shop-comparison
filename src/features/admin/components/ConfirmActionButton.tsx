"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ErrorMessage } from "@/components/feedback/ErrorMessage";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/actionResult";
import { useAdminFeedback } from "../hooks/useAdminFeedback";

const REFRESH_ERROR_CODES: string[] = ["VALIDATION", "NOT_FOUND"];

const NETWORK_ERROR_MESSAGE =
  "通信できませんでした。電波の良い場所で再試行してください";

type Props = {
  label: string;
  title: string;
  description: string;
  confirmLabel: string;
  successMessage: string;
  action: (input: unknown) => Promise<ActionResult<null>>;
  input: Record<string, string>;
  variant?: "default" | "outline";
};

// 締切・再開・決定のボタンと確認ダイアログ（M-02）。失敗したら状態を変えずにエラーと再試行を表示する（SP7）
export function ConfirmActionButton({
  label,
  title,
  description,
  confirmLabel,
  successMessage,
  action,
  input,
  variant = "default",
}: Props) {
  const router = useRouter();
  const { showMessage } = useAdminFeedback();
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function runAction() {
    if (isPending) return;
    setIsPending(true);
    setErrorMessage(null);
    try {
      const response = await action(input);
      if (!response.ok) {
        setErrorMessage(response.error.message);
        // 別のタブで操作済み・期限切れなどは、最新の状態の画面に切り替える
        if (REFRESH_ERROR_CODES.includes(response.error.code)) router.refresh();
        return;
      }
      setIsOpen(false);
      showMessage(successMessage);
      window.scrollTo({ top: 0 });
      router.refresh();
    } catch {
      setErrorMessage(NETWORK_ERROR_MESSAGE);
    } finally {
      setIsPending(false);
    }
  }

  return (
    <AlertDialog
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        setErrorMessage(null);
      }}
    >
      <AlertDialogTrigger asChild>
        <Button type="button" variant={variant} className="w-full">
          {label}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {errorMessage ? (
          <ErrorMessage
            message={errorMessage}
            onRetry={() => void runAction()}
          />
        ) : null}
        <AlertDialogFooter>
          {/* 失敗時にダイアログを閉じずにエラーを表示するため、自動で閉じる AlertDialogAction は使わない */}
          <Button
            type="button"
            disabled={isPending}
            onClick={() => void runAction()}
          >
            {isPending ? "処理中…" : confirmLabel}
          </Button>
          <AlertDialogCancel disabled={isPending}>キャンセル</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
