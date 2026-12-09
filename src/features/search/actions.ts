"use server";

import { z } from "zod";
import type { ActionResult } from "@/lib/actionResult";
import {
  HotpepperError,
  searchShops as searchHotpepper,
} from "@/server/hotpepper";
import {
  toSearchResultShop,
  type SearchResult,
} from "./domain/searchResultShop";
import { shopSearchConditionsSchema } from "./schema";

// SP1 店舗検索。条件をサーバー側で再検証してからAPIを呼び、画面に必要な項目だけを返す
export async function searchShops(
  input: unknown,
): Promise<ActionResult<SearchResult>> {
  const parsed = shopSearchConditionsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: {
        code: "VALIDATION",
        message: "検索条件を確認してください",
        fieldErrors: z.flattenError(parsed.error).fieldErrors,
      },
    };
  }

  const { keyword, ...rest } = parsed.data;
  try {
    const result = await searchHotpepper({
      ...rest,
      ...(keyword ? { keyword } : {}),
    });
    return {
      ok: true,
      data: {
        total: result.total,
        shops: result.shops.map(toSearchResultShop),
      },
    };
  } catch (error) {
    if (error instanceof HotpepperError) {
      // HotpepperError のメッセージにはAPIキー等の秘密情報を含めていない（src/server/hotpepper/client.ts）
      console.error("店舗を検索できませんでした", error.kind, error.message);
      return {
        ok: false,
        error: {
          code: "EXTERNAL_API",
          message: "お店の情報を取得できませんでした",
        },
      };
    }
    console.error("店舗検索で想定外のエラーが発生しました", error);
    return {
      ok: false,
      error: {
        code: "UNEXPECTED",
        message: "問題が発生しました。時間をおいて再度お試しください",
      },
    };
  }
}
