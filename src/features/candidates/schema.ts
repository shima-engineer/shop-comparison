import { z } from "zod";
import { shopIdSchema } from "@/features/shop/schema";
import { MAX_CANDIDATES } from "./domain/candidates";

// localStorage に保存した候補の検証（ブラウザ保存の値は外部入力として扱う。architecture.md 9章）
export const storedCandidatesSchema = z.object({
  shopIds: z.array(z.string().min(1)).max(MAX_CANDIDATES),
  updatedAt: z.number(),
});

export type StoredCandidates = z.infer<typeof storedCandidatesSchema>;

// 候補店舗の取得（Server Action）が受け取る店舗ID
export const candidateShopIdsSchema = z
  .array(shopIdSchema)
  .min(1)
  .max(MAX_CANDIDATES)
  .refine((ids) => new Set(ids).size === ids.length, "店舗IDが重複しています");
