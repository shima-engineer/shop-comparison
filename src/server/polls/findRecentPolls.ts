import "server-only";
import { getDb } from "../db";

export type RecentPollRecord = {
  adminTokenHash: string;
  title: string;
  status: "OPEN" | "CLOSED";
  decidedShopId: string | null;
};

// この端末で作った投票ページのうち期限内のもの（SP4「最近作った投票」）。一覧に必要な項目だけを取得する
export async function findRecentPolls(
  adminTokenHashes: string[],
  now: Date,
): Promise<RecentPollRecord[]> {
  if (adminTokenHashes.length === 0) return [];
  const polls = await getDb().poll.findMany({
    where: { adminTokenHash: { in: adminTokenHashes }, expiresAt: { gt: now } },
    select: {
      adminTokenHash: true,
      title: true,
      status: true,
      decision: { select: { shopId: true } },
    },
  });
  return polls.map((poll) => ({
    adminTokenHash: poll.adminTokenHash,
    title: poll.title,
    status: poll.status,
    decidedShopId: poll.decision?.shopId ?? null,
  }));
}
