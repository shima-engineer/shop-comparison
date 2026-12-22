import { beforeEach, describe, expect, it, vi } from "vitest";
import { closePoll, decidePoll, reopenPoll } from "@/features/admin/actions";
import { getParticipantPoll } from "@/features/poll/queries";
import { submitVote } from "@/features/vote/actions";
import { generateToken, hashToken } from "@/server/auth/tokens";
import { getDb } from "@/server/db";
import { createPoll } from "./fixtures";

const cookieJar = vi.hoisted(() => new Map<string, string>());
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => {
      const value = cookieJar.get(name);
      return value === undefined ? undefined : { name, value };
    },
    set: (name: string, value: string) => {
      cookieJar.set(name, value);
    },
  }),
}));
vi.mock("next/server", () => ({ connection: async () => {} }));

const db = getDb();
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const SHOPS = ["MOCK000001", "MOCK000003", "MOCK000005"];

async function createAdminPoll(seed: string) {
  const pollId = await createPoll(seed, SHOPS);
  const adminToken = generateToken();
  await db.poll.update({
    where: { id: pollId },
    data: { adminTokenHash: hashToken(adminToken) },
  });
  return { pollId, adminToken };
}

const vote = (pollId: string, nickname: string) =>
  submitVote({
    pollId,
    timeBand: "EITHER",
    shopId: "MOCK000001",
    nickname,
  });

const decidedEvents = () =>
  db.usageEvent.count({ where: { type: "POLL_DECIDED" } });

describe("closePoll・reopenPoll・decidePoll（締切・再開・決定）", () => {
  beforeEach(() => {
    cookieJar.clear();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("AC7-6 締切後は参加者が投票できず、再開後は投票できる", async () => {
    const { pollId, adminToken } = await createAdminPoll("action-close");

    expect(await closePoll({ adminToken })).toEqual({ ok: true, data: null });
    expect(await vote(pollId, "たろう")).toMatchObject({
      ok: false,
      error: { code: "CLOSED" },
    });
    expect((await getParticipantPoll(pollId))?.state).toBe("closed");

    expect(await reopenPoll({ adminToken })).toEqual({ ok: true, data: null });
    expect(await vote(pollId, "たろう")).toMatchObject({ ok: true });
    expect((await getParticipantPoll(pollId))?.state).toBe("open");
  });

  it("受付中に決定すると同時に締め切られ、決定後は再開できない", async () => {
    const { pollId, adminToken } = await createAdminPoll("action-decide");

    expect(await decidePoll({ adminToken, shopId: "MOCK000003" })).toEqual({
      ok: true,
      data: null,
    });

    const poll = await db.poll.findUniqueOrThrow({
      where: { id: pollId },
      select: { status: true, decision: { select: { shopId: true } } },
    });
    expect(poll).toEqual({
      status: "CLOSED",
      decision: { shopId: "MOCK000003" },
    });
    expect(await reopenPoll({ adminToken })).toMatchObject({
      ok: false,
      error: {
        code: "VALIDATION",
        message: "現在の状態ではこの操作はできません。画面を更新してください",
      },
    });
    expect(await closePoll({ adminToken })).toMatchObject({
      ok: false,
      error: { code: "VALIDATION" },
    });
  });

  it("AC7-7 決め直すと参加者用URLの決定店も新しい店になり、利用計測は最初の決定だけ記録する", async () => {
    const { pollId, adminToken } = await createAdminPoll("action-redecide");
    const before = await decidedEvents();

    await decidePoll({ adminToken, shopId: "MOCK000001" });
    expect((await getParticipantPoll(pollId))?.decidedShopId).toBe(
      "MOCK000001",
    );

    expect(
      await decidePoll({ adminToken, shopId: "MOCK000005" }),
    ).toMatchObject({ ok: true });
    const participant = await getParticipantPoll(pollId);
    expect(participant?.state).toBe("decided");
    expect(participant?.decidedShopId).toBe("MOCK000005");
    expect(await decidedEvents()).toBe(before + 1);
  });

  it("締切後でも決定でき、候補にない店には決定できない", async () => {
    const { pollId, adminToken } = await createAdminPoll("action-candidate");
    await closePoll({ adminToken });

    expect(
      await decidePoll({ adminToken, shopId: "MOCK000002" }),
    ).toMatchObject({
      ok: false,
      error: { code: "VALIDATION", message: "決定するお店を選んでください" },
    });
    expect(await db.pollDecision.findUnique({ where: { pollId } })).toBeNull();

    expect(
      await decidePoll({ adminToken, shopId: "MOCK000001" }),
    ).toMatchObject({ ok: true });
  });

  it("受付中の締切の再実行・決定前の再開の再実行は、現在の状態ではできない操作になる", async () => {
    const { adminToken } = await createAdminPoll("action-twice");

    expect(await reopenPoll({ adminToken })).toMatchObject({
      ok: false,
      error: { code: "VALIDATION" },
    });
    await closePoll({ adminToken });
    expect(await closePoll({ adminToken })).toMatchObject({
      ok: false,
      error: { code: "VALIDATION" },
    });
  });

  it("AC7-8 管理トークンが一致しない・形式が違う・参加者用の投票IDでは操作できない", async () => {
    const { pollId } = await createAdminPoll("action-forbidden");

    for (const adminToken of [generateToken(), "short", pollId]) {
      expect(await closePoll({ adminToken })).toMatchObject({
        ok: false,
        error: { code: "NOT_FOUND" },
      });
      expect(
        await decidePoll({ adminToken, shopId: "MOCK000001" }),
      ).toMatchObject({ ok: false, error: { code: "NOT_FOUND" } });
    }
    expect(await closePoll({})).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });

    const poll = await db.poll.findUniqueOrThrow({
      where: { id: pollId },
      select: { status: true, decision: true },
    });
    expect(poll).toEqual({ status: "OPEN", decision: null });
  });

  it("期限切れの投票ページは操作できない", async () => {
    const { pollId, adminToken } = await createAdminPoll("action-expired");
    const now = Date.now();
    await db.poll.update({
      where: { id: pollId },
      data: {
        createdAt: new Date(now - 91 * 24 * 60 * 60 * 1000),
        expiresAt: new Date(now - 24 * 60 * 60 * 1000),
      },
    });

    expect(await closePoll({ adminToken })).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
  });

  it("締切と投票が同時に届き、締切が先にロックを取った場合、投票は登録されない", async () => {
    const { pollId, adminToken } = await createAdminPoll("action-race");

    // 先に行ロックを取っておき、締切 → 投票の順にロックを待たせてから解放する
    const holder = db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM polls WHERE id = ${pollId} FOR UPDATE`;
      await wait(500);
    });
    await wait(100);
    const closing = closePoll({ adminToken });
    await wait(100);
    const voting = vote(pollId, "たろう");
    const [, closed, voted] = await Promise.all([holder, closing, voting]);

    expect(closed).toEqual({ ok: true, data: null });
    expect(voted).toMatchObject({ ok: false, error: { code: "CLOSED" } });
    expect(await db.answer.count({ where: { pollId } })).toBe(0);
  });
});
