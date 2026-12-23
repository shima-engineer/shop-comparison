"use server";

import { headers } from "next/headers";
import { z } from "zod";
import type { ActionResult } from "@/lib/actionResult";
import { getServerEnv } from "@/lib/env";
import {
  findAdminTokenForPoll,
  rememberAdminToken,
} from "@/server/auth/adminTokensCookie";
import { hashIpAddress } from "@/server/auth/tokens";
import { getDb } from "@/server/db";
import { getShopsByIds, HotpepperError } from "@/server/hotpepper";
import { insertPoll } from "@/server/polls/insertPoll";
import { isPollCreationLimited } from "@/server/rateLimit";
import { pollExpiresAt, resolvePollTitle } from "./domain/pollDefaults";
import { pollIdSchema } from "@/features/poll/schema";
import { createPollInputSchema } from "./schema";

const CREATE_FAILED_MESSAGE = "投票ページを作成できませんでした";

// Vercel では x-forwarded-for を Vercel 自身が実際の接続元で上書きするため、利用者は偽装できない。取れない環境（ローカル等）は1つの送信元として扱う
async function clientIpAddress(): Promise<string> {
  const headerStore = await headers();
  const forwardedFor = headerStore.get("x-forwarded-for");
  return forwardedFor?.split(",")[0]?.trim() || "unknown";
}

// SP4 投票ページの作成。ブラウザには投票IDだけを返し、管理トークンは HttpOnly Cookie にのみ保存する（architecture.md 10.2）
export async function createPoll(
  input: unknown,
): Promise<ActionResult<{ pollId: string }>> {
  const parsed = createPollInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: {
        code: "VALIDATION",
        message: "入力内容を確認してください",
        fieldErrors: z.flattenError(parsed.error).fieldErrors,
      },
    };
  }

  try {
    const now = new Date();
    const ipHash = hashIpAddress(
      await clientIpAddress(),
      getServerEnv().IP_HASH_SECRET,
    );
    // 上限に達した送信元からは、ホットペッパーAPIも呼ばない
    if (await isPollCreationLimited(getDb(), ipHash, now)) {
      return {
        ok: false,
        error: {
          code: "RATE_LIMITED",
          message:
            "短時間に作成できる上限に達しました。時間をおいて再度お試しください",
        },
      };
    }

    // 掲載終了などで取得できない店舗は候補に含めない（SP3・SP4）。結果は選んだ順を保つ
    const shops = await getShopsByIds(parsed.data.shopIds);
    if (shops.length < 2) {
      return {
        ok: false,
        error: {
          code: "VALIDATION",
          message: "候補を2店以上選んでください",
        },
      };
    }

    const { pollId, adminToken } = await insertPoll({
      shopIds: shops.map((shop) => shop.id),
      title: resolvePollTitle(parsed.data.title),
      expectedParticipants: parsed.data.expectedParticipants,
      expiresAt: pollExpiresAt(now),
      ipHash,
      now,
    });
    await rememberAdminToken(adminToken, now);
    return { ok: true, data: { pollId } };
  } catch (error) {
    if (error instanceof HotpepperError) {
      // HotpepperError のメッセージにはAPIキー等の秘密情報を含めていない（src/server/hotpepper/client.ts）
      console.error("投票ページ作成時に店舗を確認できませんでした", error.kind);
      return {
        ok: false,
        error: { code: "EXTERNAL_API", message: CREATE_FAILED_MESSAGE },
      };
    }
    // トークン・IPはログに出さない（CLAUDE.md 9章）
    console.error(
      "投票ページの作成で想定外のエラーが発生しました",
      error instanceof Error ? error.name : "unknown",
    );
    return {
      ok: false,
      error: {
        code: "UNEXPECTED",
        message: "問題が発生しました。時間をおいて再度お試しください",
      },
    };
  }
}

const ADMIN_URL_FAILED_MESSAGE = "幹事用URLを取得できませんでした";

// SC-03 作成直後の管理URL。管理トークンはページのHTMLに含めず、この端末のHttpOnly Cookieにあるものだけを返す（画面設計 SC-03）
export async function getAdminUrl(
  input: unknown,
): Promise<ActionResult<{ adminUrl: string }>> {
  const parsed = pollIdSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: { code: "VALIDATION", message: ADMIN_URL_FAILED_MESSAGE },
    };
  }

  try {
    const adminToken = await findAdminTokenForPoll(parsed.data, new Date());
    if (!adminToken) {
      return {
        ok: false,
        error: { code: "NOT_FOUND", message: ADMIN_URL_FAILED_MESSAGE },
      };
    }
    const adminUrl = new URL(
      `/admin/${adminToken}`,
      getServerEnv().APP_BASE_URL,
    );
    return { ok: true, data: { adminUrl: adminUrl.toString() } };
  } catch (error) {
    // トークンはログに出さない（CLAUDE.md 9章）
    console.error(
      "幹事用URLの取得で想定外のエラーが発生しました",
      error instanceof Error ? error.name : "unknown",
    );
    return {
      ok: false,
      error: {
        code: "UNEXPECTED",
        message: "問題が発生しました。時間をおいて再度お試しください",
      },
    };
  }
}
