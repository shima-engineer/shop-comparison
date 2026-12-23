import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  addAdminToken,
  ADMIN_TOKENS_COOKIE,
  parseAdminTokens,
  rememberAdminToken,
} from "./adminTokensCookie";
import { hashToken } from "./tokens";

const cookieStore = vi.hoisted(() => ({ get: vi.fn(), set: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: async () => cookieStore }));
// 期限内の投票ページの照合は結合テストで確認する（tests/integration/recentPolls.test.ts）
const findRecentPolls = vi.hoisted(() => vi.fn());
vi.mock("../polls/findRecentPolls", () => ({ findRecentPolls }));

const token = (n: number) => `${n}`.padStart(43, "a");

describe("管理トークンのCookie（admin_tokens）", () => {
  beforeEach(() => {
    cookieStore.get.mockReset();
    cookieStore.set.mockReset();
  });

  it("新しいトークンを末尾に追加し、同じトークンは重複させない", () => {
    expect(addAdminToken([token(1), token(2)], token(1))).toEqual([
      token(2),
      token(1),
    ]);
  });

  it("10件を超えたら古いものから捨てる", () => {
    const ten = Array.from({ length: 10 }, (_, i) => token(i));
    const result = addAdminToken(ten, token(10));
    expect(result).toHaveLength(10);
    expect(result[0]).toBe(token(1));
    expect(result[9]).toBe(token(10));
  });

  it("Cookieの値から、形式の正しいトークンだけを取り出す", () => {
    expect(parseAdminTokens(undefined)).toEqual([]);
    expect(parseAdminTokens(`${token(1)}.bad.${token(2)}`)).toEqual([
      token(1),
      token(2),
    ]);
  });

  it("HttpOnly・Secure・SameSite=Lax・Path=/・90日で保存する", async () => {
    cookieStore.get.mockReturnValue({ value: token(1) });
    findRecentPolls.mockResolvedValue([
      { adminTokenHash: hashToken(token(1)) },
    ]);

    await rememberAdminToken(token(2), new Date());

    expect(cookieStore.set).toHaveBeenCalledWith(
      ADMIN_TOKENS_COOKIE,
      `${token(1)}.${token(2)}`,
      {
        httpOnly: true,
        secure: true,
        sameSite: "lax",
        path: "/",
        maxAge: 90 * 24 * 60 * 60,
      },
    );
  });
});
