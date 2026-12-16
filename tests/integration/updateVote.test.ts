import { beforeEach, describe, expect, it, vi } from "vitest";
import { submitVote, updateVote } from "@/features/vote/actions";
import { getOwnAnswer } from "@/features/vote/queries";
import { getDb } from "@/server/db";
import { createAnswer, createPoll } from "./fixtures";

// 同じブラウザ（同じ Cookie）での操作を再現するため、Cookie を差し替えて保持する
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
const SHOPS = ["MOCK000001", "MOCK000003"];

async function voteAs(pollId: string, nickname = "たろう") {
  const result = await submitVote({
    pollId,
    timeBand: "PREFER_LUNCH",
    shopId: "MOCK000001",
    nickname,
  });
  expect(result).toMatchObject({ ok: true });
}

const change = (pollId: string, override: Record<string, unknown> = {}) =>
  updateVote({
    pollId,
    timeBand: "DINNER_ONLY",
    shopId: "MOCK000003",
    ...override,
  });

describe("updateVote・getOwnAnswer（投票内容の変更）", () => {
  beforeEach(() => {
    cookieJar.clear();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("AC6-3 同じブラウザでは自分の回答を取得でき、時間帯とお店を変更しても回答人数は増えず、名前は変わらない", async () => {
    const pollId = await createPoll("change-ok", SHOPS);
    await createAnswer(pollId, "MOCK000001", "はなこ");
    await voteAs(pollId);

    expect(await getOwnAnswer(pollId)).toEqual({
      shopId: "MOCK000001",
      timeBand: "PREFER_LUNCH",
      nickname: "たろう",
    });

    expect(await change(pollId, { nickname: "じろう" })).toEqual({
      ok: true,
      data: null,
    });

    expect(await getOwnAnswer(pollId)).toEqual({
      shopId: "MOCK000003",
      timeBand: "DINNER_ONLY",
      nickname: "たろう",
    });
    expect(await db.answer.count({ where: { pollId } })).toBe(2);
    // 他の人の回答は変わらない
    expect(
      await db.answer.findFirstOrThrow({
        where: { pollId, nickname: "はなこ" },
        select: { shopId: true, timeBand: true },
      }),
    ).toEqual({ shopId: "MOCK000001", timeBand: "EITHER" });
  });

  it("AC6-4 Cookie のない別のブラウザでは未回答で、変更もできない", async () => {
    const pollId = await createPoll("change-other", SHOPS);
    await voteAs(pollId);
    cookieJar.clear();

    expect(await getOwnAnswer(pollId)).toBeNull();
    expect(await change(pollId)).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
  });

  it("別の投票の回答者トークンでは、その投票の回答を取得・変更できない", async () => {
    const pollA = await createPoll("change-poll-a", SHOPS);
    const pollB = await createPoll("change-poll-b", SHOPS);
    await createAnswer(pollB, "MOCK000001", "はなこ");
    await voteAs(pollA);

    expect(await getOwnAnswer(pollB)).toBeNull();
    expect(await change(pollB)).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
    expect(
      await db.answer.findFirstOrThrow({
        where: { pollId: pollB },
        select: { shopId: true, timeBand: true },
      }),
    ).toEqual({ shopId: "MOCK000001", timeBand: "EITHER" });
  });

  it("AC6-6 締切後・決定後は変更できない", async () => {
    const pollId = await createPoll("change-closed", SHOPS);
    await voteAs(pollId);
    await db.poll.update({ where: { id: pollId }, data: { status: "CLOSED" } });

    expect(await change(pollId)).toMatchObject({
      ok: false,
      error: { code: "CLOSED", message: "受付は締め切られました" },
    });

    await db.poll.update({ where: { id: pollId }, data: { status: "OPEN" } });
    await db.pollDecision.create({ data: { pollId, shopId: "MOCK000001" } });
    expect(await change(pollId)).toMatchObject({
      ok: false,
      error: { code: "CLOSED" },
    });
    expect(await getOwnAnswer(pollId)).toMatchObject({
      shopId: "MOCK000001",
      timeBand: "PREFER_LUNCH",
    });
  });

  it("回答が30件に達していても変更できる", async () => {
    const pollId = await createPoll("change-limit", SHOPS);
    for (let index = 0; index < 29; index += 1) {
      await createAnswer(
        pollId,
        "MOCK000001",
        `参加者${index}`,
        `${index}-end`,
      );
    }
    await voteAs(pollId);

    expect(await change(pollId)).toMatchObject({ ok: true });
    expect(await db.answer.count({ where: { pollId } })).toBe(30);
  });

  it("その投票の候補にない店舗・不正な入力では変更できない", async () => {
    const pollId = await createPoll("change-invalid", SHOPS);
    await voteAs(pollId);

    expect(await change(pollId, { shopId: "MOCK000005" })).toMatchObject({
      ok: false,
      error: {
        code: "VALIDATION",
        fieldErrors: { shopId: ["お店を1つ選んでください"] },
      },
    });
    expect(await change(pollId, { timeBand: "MORNING" })).toMatchObject({
      ok: false,
      error: { code: "VALIDATION" },
    });
    expect(await getOwnAnswer(pollId)).toMatchObject({
      shopId: "MOCK000001",
      timeBand: "PREFER_LUNCH",
    });
  });

  it("期限切れの投票ページでは自分の回答を取得・変更できない", async () => {
    const pollId = await createPoll("change-expired", SHOPS);
    await voteAs(pollId);
    const now = Date.now();
    await db.poll.update({
      where: { id: pollId },
      data: {
        createdAt: new Date(now - 91 * 24 * 60 * 60 * 1000),
        expiresAt: new Date(now - 24 * 60 * 60 * 1000),
      },
    });

    expect(await getOwnAnswer(pollId)).toBeNull();
    expect(await change(pollId)).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
  });
});
