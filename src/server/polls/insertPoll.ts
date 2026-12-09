import "server-only";
import { getDb } from "../db";
import { generatePollId, generateToken, hashToken } from "../auth/tokens";
import { recordUsageEvent } from "../events";
import { recordPollCreation } from "../rateLimit";

export type InsertPollParams = {
  // 選んだ順。2〜5件で、取得できない店舗は呼び出し側で除いておく
  shopIds: string[];
  title: string;
  expectedParticipants: number | null;
  expiresAt: Date;
  ipHash: string;
  now: Date;
};

export type InsertedPoll = {
  pollId: string;
  // 元の値はDBに保存しない。呼び出し側でCookieに保存してから捨てる
  adminToken: string;
};

// 投票ページ・候補・利用イベント・作成回数の記録を1トランザクションで保存する（database.md 6章）
export async function insertPoll(
  params: InsertPollParams,
): Promise<InsertedPoll> {
  const pollId = generatePollId();
  const adminToken = generateToken();

  await getDb().$transaction(async (tx) => {
    await tx.poll.create({
      data: {
        id: pollId,
        adminTokenHash: hashToken(adminToken),
        title: params.title,
        expectedParticipants: params.expectedParticipants,
        createdAt: params.now,
        expiresAt: params.expiresAt,
        candidates: {
          create: params.shopIds.map((shopId, index) => ({
            shopId,
            position: index + 1,
          })),
        },
      },
    });
    await recordUsageEvent(tx, "POLL_CREATED");
    await recordPollCreation(tx, params.ipHash, params.now);
  });

  return { pollId, adminToken };
}
