import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminScreen } from "@/features/admin/components/AdminScreen";
import { getAdminPoll } from "@/features/admin/queries";

const OG_IMAGES = [{ url: "/opengraph-image.png", width: 1200, height: 630 }];

// LINEのプレビュー用の固定の警告文（SP9）。投票のタイトル・店舗情報は使わない
const title = "幹事用ページ";
const description = "このURLは幹事専用です。他の人に送らないでください";

export const metadata: Metadata = {
  title,
  description,
  // 子のページで openGraph を指定すると共通画像が引き継がれないため、サービス共通画像（src/app/opengraph-image.png）を明示する（SP9）
  openGraph: { title, description, images: OG_IMAGES },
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
