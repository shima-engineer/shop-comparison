import "server-only";
import type { Prisma, PrismaClient } from "./generated/prisma/client";

// 投票ページの作成は、同じIP（のハッシュ）から1時間に20件まで（SP4・tech-stack.md T3）
export const POLL_CREATION_LIMIT = 20;
const WINDOW_MS = 60 * 60 * 1000;

type Db = PrismaClient | Prisma.TransactionClient;

export async function isPollCreationLimited(
  db: Db,
  ipHash: string,
  now: Date,
): Promise<boolean> {
  const count = await db.pollCreationLog.count({
    where: { ipHash, createdAt: { gt: new Date(now.getTime() - WINDOW_MS) } },
  });
  return count >= POLL_CREATION_LIMIT;
}

export async function recordPollCreation(
  db: Db,
  ipHash: string,
  now: Date,
): Promise<void> {
  await db.pollCreationLog.create({ data: { ipHash, createdAt: now } });
}
