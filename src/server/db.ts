import "server-only";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaPg } from "@prisma/adapter-pg";
import { getServerEnv } from "@/lib/env";
import { PrismaClient } from "./generated/prisma/client";

// Neon（本番・プレビュー）とローカル／CIのPostgreSQLで接続方式を切り替える。
// Neonは行ロックに必要な対話型トランザクションを使うため、HTTP方式ではなくWebSocket（Pool）方式で接続する（database.md 6章）。
export function isNeonUrl(databaseUrl: string): boolean {
  return new URL(databaseUrl).hostname.endsWith(".neon.tech");
}

function createPrismaClient(databaseUrl: string): PrismaClient {
  const adapter = isNeonUrl(databaseUrl)
    ? new PrismaNeon({ connectionString: databaseUrl })
    : new PrismaPg({ connectionString: databaseUrl });
  return new PrismaClient({ adapter });
}

declare global {
  // 開発時のホットリロードで接続が増え続けないよう、グローバルに1つだけ保持する
  var prismaClient: PrismaClient | undefined;
}

export function getDb(): PrismaClient {
  globalThis.prismaClient ??= createPrismaClient(getServerEnv().DATABASE_URL);
  return globalThis.prismaClient;
}
