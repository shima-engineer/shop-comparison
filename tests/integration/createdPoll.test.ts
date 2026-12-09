import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPoll, getAdminUrl } from "@/features/poll-create/actions";
import { ADMIN_TOKENS_COOKIE } from "@/server/auth/adminTokensCookie";
import { getDb } from "@/server/db";

// Server Action・データ取得が使うリクエスト情報（Cookie・ヘッダー）を差し替える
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
  headers: async () => ({ get: () => "203.0.113.20" }),
}));

const db = getDb();
const BASE_URL = "http://localhost:3000";

// 作成から90日を過ぎた状態（作成日時より後の期限というDBの制約を保つ）
function expiredDates() {
  const now = Date.now();
  return {
    createdAt: new Date(now - 91 * 24 * 60 * 60 * 1000),
    expiresAt: new Date(now - 24 * 60 * 60 * 1000),
  };
}

// 固定データ（src/server/hotpepper/mockData.ts）の架空店舗
async function createdPoll(
  shopIds = ["MOCK000001", "MOCK000003", "MOCK000005"],
) {
  const result = await createPoll({
    title: "12/5 同期ごはん",
    expectedParticipants: "",
    shopIds,
  });
  if (!result.ok) throw new Error(`作成に失敗しました: ${result.error.code}`);
  return result.data.pollId;
}

describe("getAdminUrl（作成直後の管理URL）", () => {
  beforeEach(() => {
    cookieJar.clear();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("この端末のCookieにある管理トークンから、指定の投票ページの管理URLを返す", async () => {
    const firstPollId = await createdPoll();
    const secondPollId = await createdPoll();
    const [firstToken, secondToken] = (
      cookieJar.get(ADMIN_TOKENS_COOKIE) ?? ""
    ).split(".");

    expect(await getAdminUrl(firstPollId)).toEqual({
      ok: true,
      data: { adminUrl: `${BASE_URL}/admin/${firstToken}` },
    });
    expect(await getAdminUrl(secondPollId)).toEqual({
      ok: true,
      data: { adminUrl: `${BASE_URL}/admin/${secondToken}` },
    });
  });

  it("別の端末（Cookieに管理トークンがない）からは取得できない", async () => {
    const pollId = await createdPoll();
    const otherPollId = await createdPoll();
    // 別の投票ページの管理トークンだけを持つ端末
    const [, otherToken] = (cookieJar.get(ADMIN_TOKENS_COOKIE) ?? "").split(
      ".",
    );
    cookieJar.set(ADMIN_TOKENS_COOKIE, otherToken ?? "");

    expect(await getAdminUrl(pollId)).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
    expect(await getAdminUrl(otherPollId)).toMatchObject({ ok: true });

    cookieJar.clear();
    expect(await getAdminUrl(otherPollId)).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
  });

  it("期限切れの投票ページ・形式が違う投票IDには返さない", async () => {
    const pollId = await createdPoll();
    await db.poll.update({
      where: { id: pollId },
      data: expiredDates(),
    });

    expect(await getAdminUrl(pollId)).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
    expect(await getAdminUrl({ pollId })).toMatchObject({
      ok: false,
      error: { code: "VALIDATION" },
    });
  });
});
