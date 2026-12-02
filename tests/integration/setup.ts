import { afterAll, beforeEach } from "vitest";
import { getDb } from "@/server/db";

// テストごとに全テーブルを空にし、テスト間でデータが影響しないようにする（architecture.md 12章）
beforeEach(async () => {
  await getDb().$executeRawUnsafe(
    'TRUNCATE TABLE "answers", "poll_decisions", "poll_candidates", "polls", "poll_creation_logs", "usage_events" RESTART IDENTITY CASCADE',
  );
});

afterAll(async () => {
  await getDb().$disconnect();
});
