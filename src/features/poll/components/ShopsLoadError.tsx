"use client";

import { useRouter } from "next/navigation";
import { ErrorMessage } from "@/components/feedback/ErrorMessage";

// 投票ページの店舗情報を取得できなかったとき（API障害）。店名も保存していないため、表示できるまで投票できない（SP6）
export function ShopsLoadError() {
  const router = useRouter();
  return (
    <ErrorMessage
      message="お店の情報を取得できませんでした。時間をおいて再度お試しください"
      onRetry={() => router.refresh()}
    />
  );
}
