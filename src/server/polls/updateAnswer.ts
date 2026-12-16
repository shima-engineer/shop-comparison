import "server-only";
import { getDb } from "../db";
import type { TimeBand } from "../generated/prisma/client";

export type UpdateAnswerParams = {
  pollId: string;
  shopId: string;
  timeBand: TimeBand;
  voterTokenHash: string;
  now: Date;
};

export type UpdateAnswerResult =
  "updated" | "not_found" | "closed" | "not_candidate" | "no_answer";

// 本人の回答の時間帯・お店を変更する。ニックネームは変更しない。件数は増えないため上限は確認しない（SP6）。
// 締切と同時の変更が通らないよう、投票ページの行をロックしてから状態・期限を確認する（database.md 6章）
export async function updateAnswer(
  params: UpdateAnswerParams,
): Promise<UpdateAnswerResult> {
  return getDb().$transaction(async (tx) => {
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
      },
    });
    if (poll.status === "CLOSED" || poll.decision) return "closed";
    if (poll.candidates.length === 0) return "not_candidate";

    const updated = await tx.answer.updateMany({
      where: { pollId: params.pollId, voterTokenHash: params.voterTokenHash },
      data: { shopId: params.shopId, timeBand: params.timeBand },
    });
    return updated.count === 0 ? "no_answer" : "updated";
  });
}
