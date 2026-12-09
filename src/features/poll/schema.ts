import { z } from "zod";

// 投票ID（base64url の22文字。src/server/auth/tokens.ts）。URL・ブラウザ保存の値は外部入力として検証する
export const pollIdSchema = z.string().regex(/^[A-Za-z0-9_-]{22}$/);
