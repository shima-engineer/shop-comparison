"use server";

import { z } from "zod";
import { MAX_ANSWERS } from "@/features/poll/domain/pollState";
import type { ActionError, ActionResult } from "@/lib/actionResult";
import { generateToken, hashToken } from "@/server/auth/tokens";
import {
  readVoterToken,
  rememberVoterToken,
} from "@/server/auth/voterTokenCookie";
import {
  insertAnswer,
  type InsertAnswerResult,
} from "@/server/polls/insertAnswer";
import {
  updateAnswer,
  type UpdateAnswerResult,
} from "@/server/polls/updateAnswer";
import { normalizeNickname } from "./domain/normalizeNickname";
import { submitVoteInputSchema, updateVoteInputSchema } from "./schema";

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

const UPDATE_FAILURES: Record<
  Exclude<UpdateAnswerResult, "updated">,
  ActionError
> = {
  not_found: FAILURES.not_found,
  closed: FAILURES.closed,
  not_candidate: FAILURES.not_candidate,
  // Cookie が届かない・別の投票のトークン等で本人の回答が見つからない
  no_answer: {
    code: "NOT_FOUND",
    message: "あなたの回答が見つかりませんでした。画面を再読み込みしてください",
  },
};

// SP6 投票内容の変更。Cookie の回答者トークンをハッシュ化し、その投票の本人の回答だけを更新する（README）
export async function updateVote(input: unknown): Promise<ActionResult<null>> {
  const parsed = updateVoteInputSchema.safeParse(input);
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
    const voterToken = await readVoterToken();
    if (!voterToken) return { ok: false, error: UPDATE_FAILURES.no_answer };

    const result = await updateAnswer({
      pollId: parsed.data.pollId,
      shopId: parsed.data.shopId,
      timeBand: parsed.data.timeBand,
      voterTokenHash: hashToken(voterToken),
      now: new Date(),
    });
    if (result !== "updated") {
      return { ok: false, error: UPDATE_FAILURES[result] };
    }
    return { ok: true, data: null };
  } catch (error) {
    // トークンはログに出さない（CLAUDE.md 9章）
    console.error(
      "投票の変更で想定外のエラーが発生しました",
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
