"use client";

import { useRouter } from "next/navigation";
import { ErrorMessage } from "@/components/feedback/ErrorMessage";

// マスタ取得に失敗した場合、検索フォームの代わりに表示する（SP1）
export function MastersError() {
  const router = useRouter();
  return (
    <ErrorMessage
      message="検索条件を読み込めませんでした。時間をおいて再読み込みしてください"
      onRetry={() => router.refresh()}
    />
  );
}
