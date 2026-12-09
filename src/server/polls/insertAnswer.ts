import "server-only";
import { getDb } from "../db";
import { recordUsageEvent } from "../events";
import { Prisma } from "../generated/prisma/client";
import type { TimeBand } from "../generated/prisma/client";

export type InsertAnswerParams = {
  pollId: string;
  shopId: string;
  nickname: string;
  nicknameNormalized: string;
  timeBand: TimeBand;
  voterTokenHash: string;
  // 1つの投票ページで受け付ける回答の上限（SP6）
  maxAnswers: number;
  now: Date;
};

export type InsertAnswerResult =
  | "created"
  | "not_found"
  | "closed"
  | "limit_reached"
  | "not_candidate"
  | "nickname_taken";

// 新規の回答を登録する。投票ページの行をロックしてから状態・期限・件数を確認し、同時の投票でも上限・締切を超えない（database.md 6章）
export async function insertAnswer(
  params: InsertAnswerParams,
): Promise<InsertAnswerResult> {
  try {
    return await getDb().$transaction(async (tx) => {
      const locked = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM polls WHERE id = ${params.pollId} AND expires_at > ${params.now} FOR UPDATE`;
      if (locked.length === 0) return "not_found";

      const poll = await tx.poll.findUniqueOrThrow({
        where: { id: params.pollId },
        select: {
          status: true,
          decision: { select: { shopId: true } },
          candidates: {
            where: { shopId: params.shopId },
            select: { shopId: true },
          },
          _count: { select: { answers: true } },
        },
      });
      if (poll.status === "CLOSED" || poll.decision) return "closed";
      if (poll._count.answers >= params.maxAnswers) return "limit_reached";
      if (poll.candidates.length === 0) return "not_candidate";

      const sameName = await tx.answer.findFirst({
        where: {
          pollId: params.pollId,
          nicknameNormalized: params.nicknameNormalized,
        },
        select: { id: true },
      });
      if (sameName) return "nickname_taken";

      await tx.answer.create({
        data: {
          pollId: params.pollId,
          shopId: params.shopId,
          nickname: params.nickname,
          nicknameNormalized: params.nicknameNormalized,
          timeBand: params.timeBand,
          voterTokenHash: params.voterTokenHash,
        },
      });
      await recordUsageEvent(tx, "ANSWER_CREATED");
      return "created";
    });
  } catch (error) {
    // 名前の重複はロックに加えてUNIQUE制約でも防ぐ（二重の保証）。回答者トークンは256bitの乱数のため、一意制約の違反は名前の重複とみなす
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return "nickname_taken";
    }
    throw error;
  }
}
