"use server";

import { z } from "zod";
import { MAX_ANSWERS } from "@/features/poll/domain/pollState";
import type { ActionError, ActionResult } from "@/lib/actionResult";
import { generateToken, hashToken } from "@/server/auth/tokens";
import { rememberVoterToken } from "@/server/auth/voterTokenCookie";
import {
  insertAnswer,
  type InsertAnswerResult,
} from "@/server/polls/insertAnswer";
import { normalizeNickname } from "./domain/normalizeNickname";
import { submitVoteInputSchema } from "./schema";

const FAILURES: Record<Exclude<InsertAnswerResult, "created">, ActionError> = {
  not_found: {
    code: "NOT_FOUND",
    message: "このページは存在しないか、期限が切れています",
  },
  closed: { code: "CLOSED", message: "受付は締め切られました" },
  limit_reached: {
    code: "LIMIT_REACHED",
    message: "回答数の上限に達しました。幹事に連絡してください",
  },
  not_candidate: {
    code: "VALIDATION",
    message: "入力内容を確認してください",
    fieldErrors: { shopId: ["お店を1つ選んでください"] },
  },
  nickname_taken: {
    code: "NICKNAME_TAKEN",
    message: "この名前はすでに使われています（例: たろう2）",
    fieldErrors: {
      nickname: ["この名前はすでに使われています（例: たろう2）"],
    },
  },
};

// SP6 新規の投票。回答者トークンは元の値をDBに保存せず、HttpOnly Cookie にだけ置く（README）
export async function submitVote(input: unknown): Promise<ActionResult<null>> {
  const parsed = submitVoteInputSchema.safeParse(input);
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
    const voterToken = generateToken();
    const result = await insertAnswer({
      pollId: parsed.data.pollId,
      shopId: parsed.data.shopId,
      nickname: parsed.data.nickname,
      nicknameNormalized: normalizeNickname(parsed.data.nickname),
      timeBand: parsed.data.timeBand,
      voterTokenHash: hashToken(voterToken),
      maxAnswers: MAX_ANSWERS,
      now: new Date(),
    });
    if (result !== "created") return { ok: false, error: FAILURES[result] };

    await rememberVoterToken(parsed.data.pollId, voterToken);
    return { ok: true, data: null };
  } catch (error) {
    // ニックネーム・トークンはログに出さない（CLAUDE.md 9章）
    console.error(
      "投票の登録で想定外のエラーが発生しました",
      error instanceof Error ? error.name : "unknown",
    );
    return {
      ok: false,
      error: {
        code: "UNEXPECTED",
        message: "投票できませんでした。時間をおいて再度お試しください",
      },
    };
  }
}
