import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPoll } from "@/features/poll-create/actions";
import { getRecentPolls } from "@/features/poll-create/queries";
import { ADMIN_TOKENS_COOKIE } from "@/server/auth/adminTokensCookie";
import { getDb } from "@/server/db";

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
  headers: async () => ({ get: () => "203.0.113.21" }),
}));
vi.mock("next/server", () => ({ connection: async () => {} }));

const db = getDb();

async function createdPoll(title: string) {
  const result = await createPoll({
    title,
    expectedParticipants: "",
    shopIds: ["MOCK000001", "MOCK000003"],
  });
  if (!result.ok) throw new Error(`作成に失敗しました: ${result.error.code}`);
  return result.data.pollId;
}

const cookieTokens = () =>
  (cookieJar.get(ADMIN_TOKENS_COOKIE) ?? "").split(".").filter(Boolean);

async function expire(pollId: string) {
  const now = Date.now();
  await db.poll.update({
    where: { id: pollId },
    data: {
      createdAt: new Date(now - 91 * 24 * 60 * 60 * 1000),
      expiresAt: new Date(now - 24 * 60 * 60 * 1000),
    },
  });
}

describe("getRecentPolls（最近作った投票）", () => {
  beforeEach(async () => {
    cookieJar.clear();
    await db.pollCreationLog.deleteMany();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("この端末のCookieにある投票ページの、タイトル・状態・管理URLを返す", async () => {
    await createdPoll("12/5 同期ごはん");
    const [token] = cookieTokens();

    expect(await getRecentPolls()).toEqual([
      {
        title: "12/5 同期ごはん",
        state: "open",
        adminPath: `/admin/${token}`,
      },
    ]);
  });

  it("新しく作った投票ページを上にして返す", async () => {
    await createdPoll("1つ目");
    await createdPoll("2つ目");
    await createdPoll("3つ目");

    expect((await getRecentPolls()).map((poll) => poll.title)).toEqual([
      "3つ目",
      "2つ目",
      "1つ目",
    ]);
  });

  it("締切・決定済みの状態を返す", async () => {
    const closedId = await createdPoll("締切の投票");
    const decidedId = await createdPoll("決定の投票");
    await db.poll.update({
      where: { id: closedId },
      data: { status: "CLOSED" },
    });
    await db.pollDecision.create({
      data: { pollId: decidedId, shopId: "MOCK000001", decidedAt: new Date() },
    });

    const states = (await getRecentPolls()).map((poll) => [
      poll.title,
      poll.state,
    ]);
    expect(states).toEqual(
      expect.arrayContaining([
        ["締切の投票", "closed"],
        ["決定の投票", "decided"],
      ]),
    );
  });

  it("期限切れの投票ページは表示しない", async () => {
    const expiredId = await createdPoll("期限切れの投票");
    await createdPoll("期限内の投票");
    await expire(expiredId);

    expect((await getRecentPolls()).map((poll) => poll.title)).toEqual([
      "期限内の投票",
    ]);
  });

  it("Cookieがない・壊れた値・他の端末で作った投票ページは表示しない", async () => {
    expect(await getRecentPolls()).toEqual([]);

    await createdPoll("他の端末の投票");
    cookieJar.set(ADMIN_TOKENS_COOKIE, `broken.${"x".repeat(43)}`);

    expect(await getRecentPolls()).toEqual([]);
  });

  it("次に作成したとき、期限切れの投票ページの管理トークンをCookieから除く", async () => {
    const expiredId = await createdPoll("期限切れの投票");
    await createdPoll("期限内の投票");
    const [expiredToken, validToken] = cookieTokens();
    await expire(expiredId);

    await createdPoll("新しい投票");

    const tokens = cookieTokens();
    expect(tokens).toHaveLength(2);
    expect(tokens).not.toContain(expiredToken);
    expect(tokens[0]).toBe(validToken);
  });
});
