import { beforeEach, describe, expect, it, vi } from "vitest";
import { getAdminPoll } from "@/features/admin/queries";
import { generateToken, hashToken } from "@/server/auth/tokens";
import { getDb } from "@/server/db";
import type { TimeBand } from "@/server/generated/prisma/client";
import { createPoll, hash64 } from "./fixtures";

vi.mock("next/server", () => ({ connection: async () => {} }));

const db = getDb();
// 固定データ（src/server/hotpepper/mockData.ts）の架空店舗。
// MOCK000001: 昼○・夜○、MOCK000003: 昼○・夜未確認、MOCK000005: 昼✕・夜○
const SHOPS = ["MOCK000001", "MOCK000003", "MOCK000005"];

// 実際の管理トークンで照合できる投票ページを作る
async function createAdminPoll(seed: string) {
  const pollId = await createPoll(seed, SHOPS);
  const adminToken = generateToken();
  await db.poll.update({
    where: { id: pollId },
    data: { adminTokenHash: hashToken(adminToken), expectedParticipants: 6 },
  });
  return { pollId, adminToken };
}

async function answer(
  pollId: string,
  shopId: string,
  nickname: string,
  timeBand: TimeBand,
) {
  await db.answer.create({
    data: {
      pollId,
      shopId,
      nickname,
      nicknameNormalized: nickname,
      timeBand,
      voterTokenHash: hash64(`voter-${pollId}-${nickname}-end`),
    },
  });
}

describe("getAdminPoll（幹事向けの集計）", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("票数順の集計・時間帯の集計・参加できない可能性・五十音順の回答者名を返す", async () => {
    const { pollId, adminToken } = await createAdminPoll("admin-tally");
    await answer(pollId, "MOCK000005", "ゆう", "LUNCH_ONLY");
    await answer(pollId, "MOCK000003", "たろう", "DINNER_ONLY");
    await answer(pollId, "MOCK000005", "はなこ", "PREFER_LUNCH");
    await answer(pollId, "MOCK000001", "けん", "EITHER");

    const poll = await getAdminPoll(adminToken);

    expect(poll).toMatchObject({
      pollId,
      pollUrl: `http://localhost:3000/p/${pollId}`,
      title: "テストの投票",
      state: "open",
      answerCount: 4,
      expectedParticipants: 6,
      timeBandCounts: {
        LUNCH_ONLY: 1,
        PREFER_LUNCH: 1,
        EITHER: 1,
        PREFER_DINNER: 0,
        DINNER_ONLY: 1,
      },
      hasLunchOnlyAndDinnerOnly: true,
      respondentNames: ["けん", "たろう", "はなこ", "ゆう"],
    });
    expect(
      poll?.shopTallies.map(({ shopId, votes, isTied, risks, card }) => ({
        shopId,
        votes,
        isTied,
        risks,
        name: card?.name,
      })),
    ).toEqual([
      {
        shopId: "MOCK000005",
        votes: 2,
        isTied: false,
        risks: ["昼しか行けない1人が参加できない可能性"],
        name: "焼肉 ひので",
      },
      {
        shopId: "MOCK000001",
        votes: 1,
        isTied: true,
        risks: [],
        name: "炭火焼 たけ",
      },
      {
        shopId: "MOCK000003",
        votes: 1,
        isTied: true,
        risks: ["夜営業が未確認のため、夜しか行けない1人が参加できるか不明"],
        name: "和食 さくら",
      },
    ]);
  });

  it("AC7-5 画面に渡すデータに、各人の選択内容・ハッシュ値・回答者トークンを含めない", async () => {
    const { pollId, adminToken } = await createAdminPoll("admin-private");
    await answer(pollId, "MOCK000005", "たろう", "LUNCH_ONLY");
    await answer(pollId, "MOCK000001", "はなこ", "DINNER_ONLY");

    const poll = await getAdminPoll(adminToken);
    const serialized = JSON.stringify(poll);

    expect(serialized).not.toContain(hashToken(adminToken));
    expect(serialized).not.toContain(adminToken);
    expect(serialized).not.toContain("voter-");
    // 名前は名前の一覧にだけ含まれ、店舗・時間帯と組になっていない
    expect(serialized.match(/たろう/g)).toHaveLength(1);
    expect(Object.keys(poll ?? {})).not.toContain("answers");
  });

  it("回答0件の投票ページも取得でき、全店0票で同票にしない", async () => {
    const { adminToken } = await createAdminPoll("admin-empty");

    const poll = await getAdminPoll(adminToken);

    expect(poll?.answerCount).toBe(0);
    expect(poll?.respondentNames).toEqual([]);
    expect(
      poll?.shopTallies.map((tally) => [tally.shopId, tally.isTied]),
    ).toEqual([
      ["MOCK000001", false],
      ["MOCK000003", false],
      ["MOCK000005", false],
    ]);
  });

  it("管理トークンが一致しない・形式が違う・期限切れなら null", async () => {
    const { pollId, adminToken } = await createAdminPoll("admin-404");

    expect(await getAdminPoll(generateToken())).toBeNull();
    expect(await getAdminPoll("short")).toBeNull();
    expect(await getAdminPoll(pollId)).toBeNull();

    const now = Date.now();
    await db.poll.update({
      where: { id: pollId },
      data: {
        createdAt: new Date(now - 91 * 24 * 60 * 60 * 1000),
        expiresAt: new Date(now - 24 * 60 * 60 * 1000),
      },
    });
    expect(await getAdminPoll(adminToken)).toBeNull();
  });
});
