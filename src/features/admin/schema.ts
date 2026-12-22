import { z } from "zod";
import { shopIdSchema } from "@/features/shop/schema";

// 管理トークン（256bit。base64urlで43文字。src/server/auth/tokens.ts）。形式が違うものはDBを検索せずに404にする
export const adminTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);

// 締切・再開の入力（SP7）。管理トークンは画面のURLから渡され、サーバーでハッシュ化して照合する
export const pollStatusInputSchema = z.object({
  adminToken: adminTokenSchema,
});

// 決定（決め直し）の入力（SP7）。候補に含まれるかはサーバーの行ロック内で確認する
export const decidePollInputSchema = pollStatusInputSchema.extend({
  shopId: shopIdSchema,
});
