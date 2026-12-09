import "server-only";
import { getDb } from "../db";

// 参加者向けの投票ページ（architecture.md 3.1）。店ごとの票数・回答者名・ハッシュ値は取得しない（AC4-4・AC6-5）
export type ParticipantPollRecord = {
  title: string;
  status: "OPEN" | "CLOSED";
  expectedParticipants: number | null;
  // 作成時の順（候補の並び順）
  shopIds: string[];
  answerCount: number;
  decidedShopId: string | null;
};

// 期限内の投票ページを取得する。期限切れは存在しない場合と同じく null を返す（SP9）
export async function findParticipantPoll(
  pollId: string,
  now: Date,
): Promise<ParticipantPollRecord | null> {
  const poll = await getDb().poll.findFirst({
    where: { id: pollId, expiresAt: { gt: now } },
    select: {
      title: true,
      status: true,
      expectedParticipants: true,
      candidates: { select: { shopId: true }, orderBy: { position: "asc" } },
      decision: { select: { shopId: true } },
      _count: { select: { answers: true } },
    },
  });
  if (!poll) return null;
  return {
    title: poll.title,
    status: poll.status,
    expectedParticipants: poll.expectedParticipants,
    shopIds: poll.candidates.map((candidate) => candidate.shopId),
    answerCount: poll._count.answers,
    decidedShopId: poll.decision?.shopId ?? null,
  };
}
