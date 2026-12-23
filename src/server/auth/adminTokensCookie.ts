import "server-only";
import { cookies } from "next/headers";
import { getDb } from "../db";
import { findRecentPolls } from "../polls/findRecentPolls";
import { hashToken } from "./tokens";

// 作成した投票の管理トークンを、この端末のHttpOnly Cookieに保存する（SP4・tech-stack.md T3）。
// JavaScriptから読める localStorage／sessionStorage には置かない（XSS時の持ち出し防止）
export const ADMIN_TOKENS_COOKIE = "admin_tokens";
export const MAX_ADMIN_TOKENS = 10;
const MAX_AGE_SECONDS = 90 * 24 * 60 * 60;

// base64url のトークンには「.」が含まれないため、区切り文字に使う
const SEPARATOR = ".";
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

// 改ざん・破損した値は捨てる（Cookieの値は外部入力として扱う）
export function parseAdminTokens(value: string | undefined): string[] {
  if (!value) return [];
  return value
    .split(SEPARATOR)
    .filter((token) => TOKEN_PATTERN.test(token))
    .slice(-MAX_ADMIN_TOKENS);
}

// 新しいトークンを末尾に追加し、上限を超えた分は古いものから捨てる
export function addAdminToken(tokens: string[], token: string): string[] {
  return [...tokens.filter((current) => current !== token), token].slice(
    -MAX_ADMIN_TOKENS,
  );
}

// この端末のCookieにある管理トークン（古い順）
export async function readAdminTokens(): Promise<string[]> {
  const cookieStore = await cookies();
  return parseAdminTokens(cookieStore.get(ADMIN_TOKENS_COOKIE)?.value);
}

// 期限切れ・削除済みの投票ページのトークンは、ここで Cookie から除く。
// 画面の描画中は Cookie を書き換えられないため、Cookie を書く作成時にまとめて行う（ユーザー承認 #21）
export async function rememberAdminToken(
  token: string,
  now: Date,
): Promise<void> {
  const cookieStore = await cookies();
  const currentTokens = parseAdminTokens(
    cookieStore.get(ADMIN_TOKENS_COOKIE)?.value,
  );
  const validHashes = new Set(
    (await findRecentPolls(currentTokens.map(hashToken), now)).map(
      (poll) => poll.adminTokenHash,
    ),
  );
  const tokens = addAdminToken(
    currentTokens.filter((current) => validHashes.has(hashToken(current))),
    token,
  );
  cookieStore.set(ADMIN_TOKENS_COOKIE, tokens.join(SEPARATOR), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

// この端末のCookieにある管理トークンのうち、指定の投票ページのものを返す（作成完了画面の管理URL。architecture.md 7章）。
// 照合はハッシュで行い、他の端末で作られた投票ページ・期限切れの投票ページには null を返す
export async function findAdminTokenForPoll(
  pollId: string,
  now: Date,
): Promise<string | null> {
  const cookieStore = await cookies();
  const tokens = parseAdminTokens(cookieStore.get(ADMIN_TOKENS_COOKIE)?.value);
  if (tokens.length === 0) return null;

  const hashes = new Map(tokens.map((token) => [hashToken(token), token]));
  const poll = await getDb().poll.findFirst({
    where: {
      id: pollId,
      expiresAt: { gt: now },
      adminTokenHash: { in: [...hashes.keys()] },
    },
    select: { adminTokenHash: true },
  });
  return poll ? (hashes.get(poll.adminTokenHash) ?? null) : null;
}
