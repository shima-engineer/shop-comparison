import "server-only";
import { cookies } from "next/headers";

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

export async function rememberAdminToken(token: string): Promise<void> {
  const cookieStore = await cookies();
  const tokens = addAdminToken(
    parseAdminTokens(cookieStore.get(ADMIN_TOKENS_COOKIE)?.value),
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
