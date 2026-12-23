import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

// Vercel Cron は Authorization: Bearer {CRON_SECRET} を付けて呼び出す（architecture.md 3章・tech-stack.md T2）
export function isValidCronAuthorization(
  authorization: string | null,
  cronSecret: string,
): boolean {
  if (authorization === null) return false;
  // 長さの違いで処理時間が変わらないよう、ハッシュで長さをそろえてから定数時間で比較する
  const actual = createHash("sha256").update(authorization).digest();
  const expected = createHash("sha256").update(`Bearer ${cronSecret}`).digest();
  return timingSafeEqual(actual, expected);
}
