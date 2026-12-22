import "server-only";
import { getDb } from "../db";
import type { TimeBand } from "../generated/prisma/client";

// 幹事向けの投票ページ（architecture.md 3.1）。回答の選択内容と名前は別々に取得し、組にして返さない（AC7-5）
export type AdminPollRecord = {
  pollId: string;
  title: string;
  status: "OPEN" | "CLOSED";
  expectedParticipants: number | null;
  // 作成時の順（候補の並び順）
  shopIds: string[];
  decidedShopId: string | null;
  // 回答の順や名前と対応しないよう、店舗ID・時間帯の順で並べる
  answers: { shopId: string; timeBand: TimeBand }[];
  nicknames: string[];
};

// 管理トークンのハッシュが一致する期限内の投票ページ。一致しない・期限切れは null（SP4・SP9）
export async function findAdminPoll(
  adminTokenHash: string,
  now: Date,
): Promise<AdminPollRecord | null> {
  const poll = await getDb().poll.findFirst({
    where: { adminTokenHash, expiresAt: { gt: now } },
    select: {
      id: true,
      title: true,
      status: true,
      expectedParticipants: true,
      candidates: { select: { shopId: true }, orderBy: { position: "asc" } },
      decision: { select: { shopId: true } },
      answers: {
        select: { shopId: true, timeBand: true },
        orderBy: [{ shopId: "asc" }, { timeBand: "asc" }],
      },
    },
  });
  if (!poll) return null;

  const nicknames = await getDb().answer.findMany({
    where: { pollId: poll.id },
    select: { nickname: true },
    orderBy: { nickname: "asc" },
  });
  return {
    pollId: poll.id,
    title: poll.title,
    status: poll.status,
    expectedParticipants: poll.expectedParticipants,
    shopIds: poll.candidates.map((candidate) => candidate.shopId),
    decidedShopId: poll.decision?.shopId ?? null,
    answers: poll.answers,
    nicknames: nicknames.map((answer) => answer.nickname),
  };
}
