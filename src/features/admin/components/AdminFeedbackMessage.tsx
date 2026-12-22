"use client";

import { useAdminFeedback } from "../hooks/useAdminFeedback";

// 成功の通知（画面設計5章）。トーストの代わりに画面上部に表示する（ユーザー承認 #19）
export function AdminFeedbackMessage() {
  const { message } = useAdminFeedback();
  if (!message) return null;
  return (
    <p role="status" className="rounded-md border p-3 text-sm font-bold">
      {message}
    </p>
  );
}
