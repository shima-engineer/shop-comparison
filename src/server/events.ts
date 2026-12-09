import "server-only";
import type {
  Prisma,
  PrismaClient,
  UsageEventType,
} from "./generated/prisma/client";

// 利用計測（SP9・要件12章）。投票ページ・個人を特定する情報は記録しない
export async function recordUsageEvent(
  db: PrismaClient | Prisma.TransactionClient,
  type: UsageEventType,
): Promise<void> {
  await db.usageEvent.create({ data: { type } });
}
