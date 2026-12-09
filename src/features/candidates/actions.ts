"use server";

import type { ActionResult } from "@/lib/actionResult";
import { getShopsByIds, HotpepperError } from "@/server/hotpepper";
import {
  toCandidateShops,
  type CandidateShop,
} from "@/features/shop/domain/candidateShop";
import { candidateShopIdsSchema } from "./schema";

// SC-02 候補店舗の取得。ブラウザに保存した店舗IDから、表示のたびに最新の店舗情報を取得する（店舗情報はキャッシュしない。tech-stack.md T1）
export async function getCandidateShops(
  input: unknown,
): Promise<ActionResult<CandidateShop[]>> {
  const parsed = candidateShopIdsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: { code: "VALIDATION", message: "候補のお店を確認してください" },
    };
  }

  try {
    const shops = await getShopsByIds(parsed.data);
    return { ok: true, data: toCandidateShops(parsed.data, shops) };
  } catch (error) {
    if (error instanceof HotpepperError) {
      // HotpepperError のメッセージにはAPIキー等の秘密情報を含めていない（src/server/hotpepper/client.ts）
      console.error(
        "候補のお店を取得できませんでした",
        error.kind,
        error.message,
      );
      return {
        ok: false,
        error: {
          code: "EXTERNAL_API",
          message: "お店の情報を取得できませんでした",
        },
      };
    }
    console.error("候補のお店の取得で想定外のエラーが発生しました", error);
    return {
      ok: false,
      error: {
        code: "UNEXPECTED",
        message: "問題が発生しました。時間をおいて再度お試しください",
      },
    };
  }
}
