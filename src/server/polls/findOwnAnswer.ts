import "server-only";
import { getDb } from "../db";
import type { TimeBand } from "../generated/prisma/client";

// 本人の回答（SC-05「投票済み」）。回答者トークンのハッシュが一致する1件だけを取得する（architecture.md 3.1）
export type OwnAnswerRecord = {
  shopId: string;
  timeBand: TimeBand;
  nickname: string;
};

export async function findOwnAnswer(
  pollId: string,
  voterTokenHash: string,
  now: Date,
): Promise<OwnAnswerRecord | null> {
  return getDb().answer.findFirst({
    where: { pollId, voterTokenHash, poll: { expiresAt: { gt: now } } },
    select: { shopId: true, timeBand: true, nickname: true },
  });
}
