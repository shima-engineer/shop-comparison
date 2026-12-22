import "server-only";
import { getDb } from "../db";
import { recordUsageEvent } from "../events";
import type { Prisma } from "../generated/prisma/client";

export type PollStatusResult = "updated" | "not_found" | "invalid_state";

export type DecidePollResult = "updated" | "not_found" | "not_candidate";

type LockedPoll = {
  id: string;
  status: "OPEN" | "CLOSED";
  decidedShopId: string | null;
};

// 管理トークンのハッシュが一致する期限内の投票ページの行をロックしてから状態を読む。
// 締切と同時の投票・決定どうしの競合を順番に処理する（database.md 6章）
async function lockPoll(
  tx: Prisma.TransactionClient,
  adminTokenHash: string,
  now: Date,
): Promise<LockedPoll | null> {
  const locked = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM polls WHERE admin_token_hash = ${adminTokenHash} AND expires_at > ${now} FOR UPDATE`;
  const pollId = locked[0]?.id;
  if (pollId === undefined) return null;

  const poll = await tx.poll.findUniqueOrThrow({
    where: { id: pollId },
    select: { status: true, decision: { select: { shopId: true } } },
  });
  return {
    id: pollId,
    status: poll.status,
    decidedShopId: poll.decision?.shopId ?? null,
  };
}

// 受付中（未決定）のみ締め切れる（SP7）
export async function closePoll(
  adminTokenHash: string,
  now: Date,
): Promise<PollStatusResult> {
  return getDb().$transaction(async (tx) => {
    const poll = await lockPoll(tx, adminTokenHash, now);
    if (!poll) return "not_found";
    if (poll.status !== "OPEN" || poll.decidedShopId !== null) {
      return "invalid_state";
    }
    await tx.poll.update({
      where: { id: poll.id },
      data: { status: "CLOSED" },
    });
    return "updated";
  });
}

// 決定前の締切のみ再開できる（SP7。決定後は再開不可。database.md 6章）
export async function reopenPoll(
  adminTokenHash: string,
  now: Date,
): Promise<PollStatusResult> {
  return getDb().$transaction(async (tx) => {
    const poll = await lockPoll(tx, adminTokenHash, now);
    if (!poll) return "not_found";
    if (poll.status !== "CLOSED" || poll.decidedShopId !== null) {
      return "invalid_state";
    }
    await tx.poll.update({ where: { id: poll.id }, data: { status: "OPEN" } });
    return "updated";
  });
}

// 候補から1店に決定する。受付中なら同時に締め切り、決定済みなら別の店に決め直せる（SP7）。
// 決定店・締切・利用計測は1トランザクションで更新する（database.md 6章）
export async function decidePoll(
  adminTokenHash: string,
  shopId: string,
  now: Date,
): Promise<DecidePollResult> {
  return getDb().$transaction(async (tx) => {
    const poll = await lockPoll(tx, adminTokenHash, now);
    if (!poll) return "not_found";

    const candidate = await tx.pollCandidate.findUnique({
      where: { pollId_shopId: { pollId: poll.id, shopId } },
      select: { shopId: true },
    });
    if (!candidate) return "not_candidate";

    await tx.pollDecision.upsert({
      where: { pollId: poll.id },
      create: { pollId: poll.id, shopId, decidedAt: now },
      update: { shopId, decidedAt: now },
    });
    if (poll.status === "OPEN") {
      await tx.poll.update({
        where: { id: poll.id },
        data: { status: "CLOSED" },
      });
    }
    // 決め直しのたびに記録すると「決定まで進んだ投票」を重複して数えるため、最初の決定のみ記録する（ユーザー承認 #19）
    if (poll.decidedShopId === null) {
      await recordUsageEvent(tx, "POLL_DECIDED");
    }
    return "updated";
  });
}
