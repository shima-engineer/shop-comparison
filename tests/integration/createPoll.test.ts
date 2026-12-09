import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPoll } from "@/features/poll-create/actions";
import { ADMIN_TOKENS_COOKIE } from "@/server/auth/adminTokensCookie";
import { hashToken } from "@/server/auth/tokens";
import { getDb } from "@/server/db";

// Server Action が使うリクエスト情報（Cookie・ヘッダー）を差し替える
const cookieJar = vi.hoisted(() => new Map<string, string>());
const requestHeaders = vi.hoisted(() => new Map<string, string>());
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
  headers: async () => ({
    get: (name: string) => requestHeaders.get(name) ?? null,
  }),
}));

const db = getDb();
// 固定データ（src/server/hotpepper/mockData.ts）の架空店舗
const SHOPS = ["MOCK000001", "MOCK000002", "MOCK000003"];

const input = (override: Record<string, unknown> = {}) => ({
  title: "",
  expectedParticipants: "",
  shopIds: SHOPS.slice(0, 2),
  ...override,
});

async function createdPollId(override: Record<string, unknown> = {}) {
  const result = await createPoll(input(override));
  if (!result.ok) throw new Error(`作成に失敗しました: ${result.error.code}`);
  return result.data.pollId;
}

function savedAdminTokens(): string[] {
  return (cookieJar.get(ADMIN_TOKENS_COOKIE) ?? "").split(".").filter(Boolean);
}

describe("createPoll（投票ページの作成）", () => {
  beforeEach(() => {
    cookieJar.clear();
    requestHeaders.clear();
    requestHeaders.set("x-forwarded-for", "203.0.113.10, 10.0.0.1");
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("AC4-1 タイトル未入力で作成すると「お店決めの投票」で作成され、候補を選んだ順に保存する", async () => {
    const pollId = await createdPollId({
      shopIds: ["MOCK000003", "MOCK000001"],
      expectedParticipants: "6",
    });

    const poll = await db.poll.findUniqueOrThrow({
      where: { id: pollId },
      include: { candidates: { orderBy: { position: "asc" } } },
    });
    expect(poll.title).toBe("お店決めの投票");
    expect(poll.expectedParticipants).toBe(6);
    expect(poll.status).toBe("OPEN");
    expect(poll.candidates.map((c) => [c.shopId, c.position])).toEqual([
      ["MOCK000003", 1],
      ["MOCK000001", 2],
    ]);
    // 有効期限は作成から90日
    expect(poll.expiresAt.getTime() - poll.createdAt.getTime()).toBe(
      90 * 24 * 60 * 60 * 1000,
    );
  });

  it("AC4-3 投票IDと管理トークンは別々の値で、管理トークンはブラウザに返さずHttpOnly Cookieにだけ保存する", async () => {
    const result = await createPoll(input({ title: "12/5 同期ごはん" }));

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(Object.keys(result.data)).toEqual(["pollId"]);
    const [adminToken] = savedAdminTokens();
    expect(adminToken).toHaveLength(43);
    expect(adminToken).not.toContain(result.data.pollId);

    const poll = await db.poll.findUniqueOrThrow({
      where: { id: result.data.pollId },
    });
    expect(poll.title).toBe("12/5 同期ごはん");
    // DBには管理トークンのハッシュだけを保存する
    expect(poll.adminTokenHash).toBe(hashToken(adminToken ?? ""));
    expect(poll.adminTokenHash).not.toBe(adminToken);
  });

  it("AC4-5 管理トークンを1文字変えると、投票ページが見つからない", async () => {
    const pollId = await createdPollId();
    const [adminToken = ""] = savedAdminTokens();
    const lastChar = adminToken.at(-1) === "A" ? "B" : "A";
    const altered = `${adminToken.slice(0, -1)}${lastChar}`;

    expect(
      await db.poll.findUnique({
        where: { adminTokenHash: hashToken(adminToken) },
      }),
    ).toMatchObject({ id: pollId });
    expect(
      await db.poll.findUnique({
        where: { adminTokenHash: hashToken(altered) },
      }),
    ).toBeNull();
  });

  it("AC4-7 保存されるデータは店舗IDのみで、店舗名・住所などを含まない", async () => {
    const pollId = await createdPollId();

    const rows = await db.$queryRaw<
      Record<string, unknown>[]
    >`SELECT * FROM poll_candidates WHERE poll_id = ${pollId}`;
    expect(rows.map((row) => Object.keys(row).sort())).toEqual([
      ["poll_id", "position", "shop_id"],
      ["poll_id", "position", "shop_id"],
    ]);
    const pollColumns = Object.keys(
      (await db.$queryRaw<Record<string, unknown>[]>`SELECT * FROM polls`)[0] ??
        {},
    ).sort();
    expect(pollColumns).toEqual(
      [
        "admin_token_hash",
        "created_at",
        "expected_participants",
        "expires_at",
        "id",
        "status",
        "title",
        "updated_at",
      ].sort(),
    );
  });

  it("利用イベントと作成回数の記録を残す（IPは秘密値付きハッシュのみ）", async () => {
    await createdPollId();

    expect(await db.usageEvent.findMany()).toEqual([
      expect.objectContaining({ type: "POLL_CREATED" }),
    ]);
    const [log] = await db.pollCreationLog.findMany();
    expect(log?.ipHash).toMatch(/^[0-9a-f]{64}$/);
    expect(log?.ipHash).not.toContain("203.0.113.10");
  });

  it("作成するたびに管理トークンをCookieに追加し、10件を超えたら古いものから捨てる", async () => {
    for (let i = 0; i < 11; i++) {
      requestHeaders.set("x-forwarded-for", `203.0.113.${i}`);
      await createdPollId();
    }
    expect(savedAdminTokens()).toHaveLength(10);
  });

  it("同じ送信元からの作成は1時間に20件までで、21件目は RATE_LIMITED になり保存しない", async () => {
    for (let i = 0; i < 20; i++) {
      await createdPollId();
    }

    const result = await createPoll(input());

    expect(result).toMatchObject({
      ok: false,
      error: { code: "RATE_LIMITED" },
    });
    expect(await db.poll.count()).toBe(20);

    // 別の送信元からは作成できる
    requestHeaders.set("x-forwarded-for", "198.51.100.1");
    expect((await createPoll(input())).ok).toBe(true);
  });

  it("取得できない店舗は候補に含めず、2店未満になる場合は作成しない", async () => {
    const pollId = await createdPollId({
      shopIds: ["MOCK000001", "MOCK999999", "MOCK000002"],
    });
    const candidates = await db.pollCandidate.findMany({
      where: { pollId },
      orderBy: { position: "asc" },
    });
    expect(candidates.map((c) => [c.shopId, c.position])).toEqual([
      ["MOCK000001", 1],
      ["MOCK000002", 2],
    ]);

    const result = await createPoll(
      input({ shopIds: ["MOCK000001", "MOCK999999"] }),
    );
    expect(result).toMatchObject({
      ok: false,
      error: { code: "VALIDATION", message: "候補を2店以上選んでください" },
    });
    expect(await db.poll.count()).toBe(1);
  });

  it.each([
    ["人数1", { expectedParticipants: "1" }],
    ["人数31", { expectedParticipants: "31" }],
    ["人数2.5", { expectedParticipants: "2.5" }],
    ["候補1店", { shopIds: ["MOCK000001"] }],
    ["タイトル31文字", { title: "あ".repeat(31) }],
  ])("AC4-2 %sの場合は VALIDATION を返し、保存しない", async (_, override) => {
    const result = await createPoll(input(override));
    expect(result).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
    expect(await db.poll.count()).toBe(0);
    expect(cookieJar.size).toBe(0);
  });
});
