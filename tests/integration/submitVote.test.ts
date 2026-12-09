import { beforeEach, describe, expect, it, vi } from "vitest";
import { submitVote } from "@/features/vote/actions";
import { hashToken } from "@/server/auth/tokens";
import { getDb } from "@/server/db";
import { createAnswer, createPoll } from "./fixtures";

// Server Action が使う Cookie を差し替え、設定内容を記録する
const cookieJar = vi.hoisted(
  () => new Map<string, { value: string; options: Record<string, unknown> }>(),
);
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => {
      const cookie = cookieJar.get(name);
      return cookie === undefined ? undefined : { name, value: cookie.value };
    },
    set: (name: string, value: string, options: Record<string, unknown>) => {
      cookieJar.set(name, { value, options });
    },
  }),
}));

const db = getDb();
const SHOPS = ["MOCK000001", "MOCK000003"];

const vote = (pollId: string, override: Record<string, unknown> = {}) =>
  submitVote({
    pollId,
    timeBand: "PREFER_LUNCH",
    shopId: "MOCK000003",
    nickname: "たろう",
    ...override,
  });

async function fillAnswers(pollId: string, count: number) {
  for (let index = 0; index < count; index += 1) {
    // ハッシュの代わりの値は末尾を0で埋めるため、「1」と「10」が同じにならないよう区切りを付ける
    await createAnswer(pollId, "MOCK000001", `参加者${index}`, `${index}-end`);
  }
}

describe("submitVote（新規の投票）", () => {
  beforeEach(() => {
    cookieJar.clear();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("回答を保存し、回答者トークンはハッシュだけをDBに、元の値をこの投票ページ用のHttpOnly Cookieに保存する", async () => {
    const pollId = await createPoll("vote-ok", SHOPS);

    expect(await vote(pollId, { nickname: " Ｔａｒｏ " })).toEqual({
      ok: true,
      data: null,
    });

    const cookie = cookieJar.get("voter_token");
    expect(cookie?.value).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(cookie?.options).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: `/p/${pollId}`,
      maxAge: 90 * 24 * 60 * 60,
    });
    const answer = await db.answer.findFirstOrThrow({ where: { pollId } });
    expect(answer).toMatchObject({
      shopId: "MOCK000003",
      timeBand: "PREFER_LUNCH",
      nickname: "Ｔａｒｏ",
      nicknameNormalized: "taro",
      voterTokenHash: hashToken(cookie?.value ?? ""),
    });
  });

  it("AC6-2 正規化して同じになるニックネームは登録できない", async () => {
    const pollId = await createPoll("vote-dup", SHOPS);
    expect(await vote(pollId, { nickname: "Taro" })).toMatchObject({
      ok: true,
    });

    for (const nickname of ["taro", "ＴＡＲＯ", " taro "]) {
      expect(await vote(pollId, { nickname })).toMatchObject({
        ok: false,
        error: {
          code: "NICKNAME_TAKEN",
          fieldErrors: {
            nickname: ["この名前はすでに使われています（例: たろう2）"],
          },
        },
      });
    }
    expect(await db.answer.count({ where: { pollId } })).toBe(1);
  });

  it("AC6-8 29件までは登録でき、30件回答済みの投票では新規回答ができない", async () => {
    const pollId = await createPoll("vote-limit", SHOPS);
    await fillAnswers(pollId, 29);

    expect(await vote(pollId, { nickname: "30人目" })).toMatchObject({
      ok: true,
    });
    expect(await vote(pollId, { nickname: "31人目" })).toMatchObject({
      ok: false,
      error: {
        code: "LIMIT_REACHED",
        message: "回答数の上限に達しました。幹事に連絡してください",
      },
    });
    expect(await db.answer.count({ where: { pollId } })).toBe(30);
  });

  it("締切後・決定後は投票できない", async () => {
    const pollId = await createPoll("vote-closed", SHOPS);
    await db.poll.update({ where: { id: pollId }, data: { status: "CLOSED" } });
    expect(await vote(pollId)).toMatchObject({
      ok: false,
      error: { code: "CLOSED", message: "受付は締め切られました" },
    });

    await db.poll.update({ where: { id: pollId }, data: { status: "OPEN" } });
    await db.pollDecision.create({ data: { pollId, shopId: "MOCK000001" } });
    expect(await vote(pollId)).toMatchObject({
      ok: false,
      error: { code: "CLOSED" },
    });
    expect(cookieJar.size).toBe(0);
  });

  it("期限切れ・存在しない投票ページには投票できない", async () => {
    const pollId = await createPoll("vote-expired", SHOPS);
    const now = Date.now();
    await db.poll.update({
      where: { id: pollId },
      data: {
        createdAt: new Date(now - 91 * 24 * 60 * 60 * 1000),
        expiresAt: new Date(now - 24 * 60 * 60 * 1000),
      },
    });

    expect(await vote(pollId)).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
    expect(await vote("AAAAAAAAAAAAAAAAAAAAAA")).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
  });

  it("その投票の候補にない店舗には投票できない", async () => {
    const pollId = await createPoll("vote-other", SHOPS);
    await createPoll("vote-other2", ["MOCK000005", "MOCK000001"]);

    expect(await vote(pollId, { shopId: "MOCK000005" })).toMatchObject({
      ok: false,
      error: { code: "VALIDATION", fieldErrors: { shopId: expect.any(Array) } },
    });
    expect(await db.answer.count({ where: { pollId } })).toBe(0);
  });

  it("AC6-1 未入力・不正な入力は VALIDATION と項目ごとのエラー", async () => {
    const pollId = await createPoll("vote-invalid", SHOPS);

    expect(
      await submitVote({ pollId, timeBand: null, shopId: null, nickname: "" }),
    ).toMatchObject({
      ok: false,
      error: {
        code: "VALIDATION",
        fieldErrors: {
          timeBand: ["時間帯を選んでください"],
          shopId: ["お店を1つ選んでください"],
          nickname: ["ニックネームを入力してください"],
        },
      },
    });
  });

  it("AC9-5 利用計測にはイベントの種類と日時だけを記録し、ニックネーム・回答内容を含めない", async () => {
    const pollId = await createPoll("vote-event", SHOPS);
    await vote(pollId, { nickname: "けいそく" });

    const events = await db.usageEvent.findMany();
    expect(events).toHaveLength(1);
    expect(events[0]?.type).toBe("ANSWER_CREATED");
    expect(Object.keys(events[0] ?? {}).sort()).toEqual(
      ["id", "occurredAt", "type"].sort(),
    );
    expect(JSON.stringify(events)).not.toContain("けいそく");
  });
});

describe("submitVote（同時の投票）", () => {
  beforeEach(() => {
    cookieJar.clear();
  });

  it("29件のときに2人が同時に投票しても、登録されるのは1件だけで30件を超えない", async () => {
    const pollId = await createPoll("vote-race-limit", SHOPS);
    await fillAnswers(pollId, 29);

    const results = await Promise.all([
      vote(pollId, { nickname: "同時A" }),
      vote(pollId, { nickname: "同時B" }),
    ]);

    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(results.find((result) => !result.ok)).toMatchObject({
      error: { code: "LIMIT_REACHED" },
    });
    expect(await db.answer.count({ where: { pollId } })).toBe(30);
  });

  it("同じ名前で同時に投票しても、登録されるのは1件だけ", async () => {
    const pollId = await createPoll("vote-race-name", SHOPS);

    const results = await Promise.all(
      ["じろう", "じろう", " じろう"].map((nickname) =>
        vote(pollId, { nickname }),
      ),
    );

    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(
      results.filter(
        (result) => !result.ok && result.error.code === "NICKNAME_TAKEN",
      ),
    ).toHaveLength(2);
    expect(await db.answer.count({ where: { pollId } })).toBe(1);
  });
});
