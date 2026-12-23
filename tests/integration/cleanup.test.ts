import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/cron/cleanup/route";
import { getParticipantPoll } from "@/features/poll/queries";
import { deleteExpiredData } from "@/server/cleanup";
import { getDb } from "@/server/db";
import { createAnswer, createPoll } from "./fixtures";

vi.mock("next/server", () => ({ connection: async () => {} }));

const db = getDb();
const CRON_SECRET = "integration-test-cron-secret-0000000000";
const DAY_MS = 24 * 60 * 60 * 1000;

// 作成から90日を過ぎた状態（作成日時より後の期限というDBの制約を保つ）
async function expire(pollId: string) {
  const now = Date.now();
  await db.poll.update({
    where: { id: pollId },
    data: {
      createdAt: new Date(now - 91 * DAY_MS),
      expiresAt: new Date(now - DAY_MS),
    },
  });
}

function cronRequest(authorization?: string) {
  return new Request("http://localhost:3000/api/cron/cleanup", {
    headers: authorization ? { authorization } : {},
  });
}

describe("90日削除（/api/cron/cleanup）", () => {
  beforeEach(() => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("CRON_SECRET がない・違う場合は401を返し、何も削除しない", async () => {
    const pollId = await createPoll("cleanup-auth");
    await expire(pollId);

    expect((await GET(cronRequest())).status).toBe(401);
    expect((await GET(cronRequest("Bearer wrong-secret"))).status).toBe(401);
    expect(await db.poll.count()).toBe(1);
  });

  it("AC9-2 期限切れの投票ページを候補・回答・決定ごと削除し、期限内の投票ページは残す", async () => {
    const expiredId = await createPoll("cleanup-expired", ["J001", "J002"]);
    await createAnswer(expiredId, "J001", "たろう");
    await db.pollDecision.create({
      data: { pollId: expiredId, shopId: "J001" },
    });
    await expire(expiredId);
    const activeId = await createPoll("cleanup-active", ["J001", "J002"]);
    await createAnswer(activeId, "J002", "はなこ");

    const response = await GET(cronRequest(`Bearer ${CRON_SECRET}`));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      deletedPolls: 1,
      deletedCreationLogs: 0,
    });
    expect(await db.poll.findUnique({ where: { id: expiredId } })).toBeNull();
    expect(await db.pollCandidate.count({ where: { pollId: expiredId } })).toBe(
      0,
    );
    expect(await db.answer.count({ where: { pollId: expiredId } })).toBe(0);
    expect(await db.pollDecision.count({ where: { pollId: expiredId } })).toBe(
      0,
    );
    expect(await getParticipantPoll(expiredId)).toBeNull();

    expect(await db.answer.count({ where: { pollId: activeId } })).toBe(1);
    expect(await db.pollCandidate.count({ where: { pollId: activeId } })).toBe(
      2,
    );
  });

  it("作成から1時間を過ぎた作成記録だけを削除し、利用イベントは残す", async () => {
    const now = Date.now();
    await db.pollCreationLog.createMany({
      data: [
        {
          ipHash: "a".repeat(64),
          createdAt: new Date(now - 2 * 60 * 60 * 1000),
        },
        { ipHash: "b".repeat(64), createdAt: new Date(now - 10 * 60 * 1000) },
      ],
    });
    await db.usageEvent.create({
      data: { type: "POLL_CREATED", occurredAt: new Date(now - 100 * DAY_MS) },
    });

    const response = await GET(cronRequest(`Bearer ${CRON_SECRET}`));

    expect(await response.json()).toEqual({
      deletedPolls: 0,
      deletedCreationLogs: 1,
    });
    expect(await db.pollCreationLog.count()).toBe(1);
    expect(await db.usageEvent.count()).toBe(1);
  });

  it("期限ちょうどの投票ページは削除し、期限の1ミリ秒前なら残す（読み取り時の expires_at > now と同じ境目）", async () => {
    const now = new Date();
    const createdAt = new Date(now.getTime() - 91 * DAY_MS);
    const atLimitId = await createPoll("cleanup-at-limit");
    const beforeLimitId = await createPoll("cleanup-before-limit");
    await db.poll.update({
      where: { id: atLimitId },
      data: { createdAt, expiresAt: now },
    });
    await db.poll.update({
      where: { id: beforeLimitId },
      data: { createdAt, expiresAt: new Date(now.getTime() + 1) },
    });

    expect(await deleteExpiredData(now)).toMatchObject({ deletedPolls: 1 });
    expect(await db.poll.findUnique({ where: { id: atLimitId } })).toBeNull();
    expect(
      await db.poll.findUnique({ where: { id: beforeLimitId } }),
    ).not.toBeNull();
  });
});
