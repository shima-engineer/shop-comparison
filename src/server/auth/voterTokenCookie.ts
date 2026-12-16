import "server-only";
import { cookies } from "next/headers";

// 回答者トークン（自分の回答を変更するための引換券。README）。投票ページごとに Path で分け、JavaScriptから読めない HttpOnly Cookie に保存する（tech-stack.md T3）
export const VOTER_TOKEN_COOKIE = "voter_token";
const MAX_AGE_SECONDS = 90 * 24 * 60 * 60;

export async function rememberVoterToken(
  pollId: string,
  token: string,
): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(VOTER_TOKEN_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: `/p/${pollId}`,
    maxAge: MAX_AGE_SECONDS,
  });
}

// Cookie の Path を投票ページごとに分けているため、そのページへのリクエストではその投票のトークンだけが届く
export async function readVoterToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(VOTER_TOKEN_COOKIE)?.value ?? null;
}
