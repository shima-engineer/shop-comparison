"use client";

import { Button } from "@/components/ui/button";

type Props = {
  message: string;
  onRetry?: () => void;
};

// 想定内のエラーを該当セクション内に表示する（画面設計5章・SP9）。エラーはトーストにしない。
export function ErrorMessage({ message, onRetry }: Props) {
  return (
    <div
      role="alert"
      className="space-y-3 rounded-md border border-dashed p-4 text-sm"
    >
      <p>{message}</p>
      {onRetry ? (
        <Button type="button" variant="outline" onClick={onRetry}>
          再試行
        </Button>
      ) : null}
    </div>
  );
}
