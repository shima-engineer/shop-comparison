import "server-only";
import { getDb } from "../db";

export type FoundPoll = {
  title: string;
  // 選んだ順（候補の並び順）
  shopIds: string[];
};

// 期限内の投票ページを取得する。期限切れは存在しない場合と同じく null を返す（SP9）
export async function findActivePoll(
  pollId: string,
  now: Date,
): Promise<FoundPoll | null> {
  const poll = await getDb().poll.findFirst({
    where: { id: pollId, expiresAt: { gt: now } },
    select: {
      title: true,
      candidates: { select: { shopId: true }, orderBy: { position: "asc" } },
    },
  });
  if (!poll) return null;
  return {
    title: poll.title,
    shopIds: poll.candidates.map((candidate) => candidate.shopId),
  };
}
