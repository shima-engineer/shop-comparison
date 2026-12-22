import { z } from "zod";

// 管理トークン（256bit。base64urlで43文字。src/server/auth/tokens.ts）。形式が違うものはDBを検索せずに404にする
export const adminTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
