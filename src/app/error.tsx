"use client";

import { ErrorMessage } from "@/components/feedback/ErrorMessage";

type Props = {
  error: unknown;
  retry: () => void;
};

// 想定外のエラー。技術的な詳細は表示しない（SP9）。サーバー側の詳細はサーバーのログに残る。
export default function ErrorPage({ retry }: Props) {
  return (
    <main className="mx-auto w-full max-w-md p-4 py-16">
      <ErrorMessage
        message="問題が発生しました。時間をおいて再度お試しください"
        onRetry={retry}
      />
    </main>
  );
}
