import { beforeEach, describe, expect, it, vi } from "vitest";
import { getParticipantPoll } from "@/features/poll/queries";
import { getDb } from "@/server/db";
import { createAnswer, createPoll } from "./fixtures";

vi.mock("next/server", () => ({ connection: async () => {} }));

const db = getDb();
// 固定データ（src/server/hotpepper/mockData.ts）の架空店舗
const SHOPS = ["MOCK000003", "MOCK000001", "MOCK000005"];

describe("getParticipantPoll（参加者向けの投票ページ）", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("AC4-4・AC6-5 回答人数だけを返し、店ごとの票数・回答者名・ハッシュ値は含まない", async () => {
    const pollId = await createPoll("participant1", SHOPS);
    await db.poll.update({
      where: { id: pollId },
      data: { expectedParticipants: 6 },
    });
    await createAnswer(pollId, "MOCK000003", "たろう");
    await createAnswer(pollId, "MOCK000003", "はなこ");

    const poll = await getParticipantPoll(pollId);

    expect(poll).toMatchObject({
      pollId,
      pollUrl: `http://localhost:3000/p/${pollId}`,
      title: "テストの投票",
      state: "open",
      answerCount: 2,
      expectedParticipants: 6,
      shopIds: SHOPS,
      decidedShopId: null,
    });
    expect(Object.keys(poll ?? {}).sort()).toEqual(
      [
        "pollId",
        "pollUrl",
        "title",
        "state",
        "answerCount",
        "expectedParticipants",
        "shopIds",
        "shops",
        "decidedShopId",
      ].sort(),
    );
    const serialized = JSON.stringify(poll);
    expect(serialized).not.toContain("たろう");
    expect(serialized).not.toContain("はなこ");
    expect(serialized).not.toMatch(/[0-9a-f]{64}/);
    // 候補は作成時の順
    expect(poll?.shops?.map((shop) => shop.shopId)).toEqual(SHOPS);
  });

  it("AC6-6・AC6-7 締切・決定済みの状態と決定店を返す", async () => {
    const pollId = await createPoll("participant2", SHOPS);
    await db.poll.update({ where: { id: pollId }, data: { status: "CLOSED" } });
    expect((await getParticipantPoll(pollId))?.state).toBe("closed");

    await db.pollDecision.create({ data: { pollId, shopId: "MOCK000001" } });
    expect(await getParticipantPoll(pollId)).toMatchObject({
      state: "decided",
      decidedShopId: "MOCK000001",
    });
  });

  it("AC9-2 期限切れ・存在しない・形式が違う投票IDは null", async () => {
    const pollId = await createPoll("participant3", SHOPS);
    const now = Date.now();
    await db.poll.update({
      where: { id: pollId },
      data: {
        createdAt: new Date(now - 91 * 24 * 60 * 60 * 1000),
        expiresAt: new Date(now - 24 * 60 * 60 * 1000),
      },
    });

    expect(await getParticipantPoll(pollId)).toBeNull();
    expect(await getParticipantPoll("AAAAAAAAAAAAAAAAAAAAAA")).toBeNull();
    expect(await getParticipantPoll("../admin")).toBeNull();
  });

  it("取得できない店舗は「取得できない」として候補の順に残す", async () => {
    const pollId = await createPoll("participant4", [
      "MOCK000001",
      "NOTFOUND01",
    ]);

    const poll = await getParticipantPoll(pollId);

    expect(poll?.shops).toEqual([
      expect.objectContaining({ shopId: "MOCK000001", status: "available" }),
      { shopId: "NOTFOUND01", status: "unavailable" },
    ]);
  });
});
