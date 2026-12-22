import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminScreen } from "@/features/admin/components/AdminScreen";
import { getAdminPoll } from "@/features/admin/queries";

// LINEのプレビュー用の固定の警告文（SP9）。投票のタイトル・店舗情報は使わない
// TODO(#24) サービス共通画像を設定する
const title = "幹事用ページ";
const description = "このURLは幹事専用です。他の人に送らないでください";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description },
  robots: { index: false, follow: false },
};

// /admin/[adminToken] 管理URL（SC-04）。トークンの照合に失敗したら404（SP4・SP9）
export default async function AdminPage({
  params,
}: PageProps<"/admin/[adminToken]">) {
  const { adminToken } = await params;
  const poll = await getAdminPoll(adminToken);
  if (!poll) notFound();

  return (
    <main className="mx-auto w-full max-w-md space-y-4 p-4">
      <AdminScreen adminToken={adminToken} poll={poll} />
    </main>
  );
}
