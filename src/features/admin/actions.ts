"use server";

import type { ActionError, ActionResult } from "@/lib/actionResult";
import { hashToken } from "@/server/auth/tokens";
import {
  closePoll as closePollRecord,
  decidePoll as decidePollRecord,
  reopenPoll as reopenPollRecord,
} from "@/server/polls/updatePollStatus";
import { decidePollInputSchema, pollStatusInputSchema } from "./schema";

const NOT_FOUND_ERROR: ActionError = {
  code: "NOT_FOUND",
  message: "このページは存在しないか、期限が切れています",
};

// 別のタブで既に締め切った等、現在の状態では行えない操作（ユーザー承認 #19）
const INVALID_STATE_ERROR: ActionError = {
  code: "VALIDATION",
  message: "現在の状態ではこの操作はできません。画面を更新してください",
};

const UNEXPECTED_ERROR: ActionError = {
  code: "UNEXPECTED",
  message: "操作できませんでした",
};

// SP7 受付を締め切る。管理URL以外（トークン不一致）からの操作は拒否する（AC7-8）
export async function closePoll(input: unknown): Promise<ActionResult<null>> {
  const parsed = pollStatusInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: NOT_FOUND_ERROR };

  try {
    const result = await closePollRecord(
      hashToken(parsed.data.adminToken),
      new Date(),
    );
    if (result === "not_found") return { ok: false, error: NOT_FOUND_ERROR };
    if (result === "invalid_state") {
      return { ok: false, error: INVALID_STATE_ERROR };
    }
    return { ok: true, data: null };
  } catch (error) {
    // 管理トークンはログに出さない（CLAUDE.md 9章）
    console.error(
      "締切で想定外のエラーが発生しました",
      error instanceof Error ? error.name : "unknown",
    );
    return { ok: false, error: UNEXPECTED_ERROR };
  }
}

// SP7 受付を再開する（決定前のみ）
export async function reopenPoll(input: unknown): Promise<ActionResult<null>> {
  const parsed = pollStatusInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: NOT_FOUND_ERROR };

  try {
    const result = await reopenPollRecord(
      hashToken(parsed.data.adminToken),
      new Date(),
    );
    if (result === "not_found") return { ok: false, error: NOT_FOUND_ERROR };
    if (result === "invalid_state") {
      return { ok: false, error: INVALID_STATE_ERROR };
    }
    return { ok: true, data: null };
  } catch (error) {
    console.error(
      "再開で想定外のエラーが発生しました",
      error instanceof Error ? error.name : "unknown",
    );
    return { ok: false, error: UNEXPECTED_ERROR };
  }
}

// SP7 このお店に決定（決め直し）。受付中なら同時に締め切る
export async function decidePoll(input: unknown): Promise<ActionResult<null>> {
  const parsed = decidePollInputSchema.safeParse(input);
  if (!parsed.success) {
    // 管理トークンの形式違いは存在しない投票ページと同じ扱いにし、店舗IDの誤りは入力エラーにする
    const isTokenValid = pollStatusInputSchema.safeParse(input).success;
    return {
      ok: false,
      error: isTokenValid
        ? { code: "VALIDATION", message: "決定するお店を選んでください" }
        : NOT_FOUND_ERROR,
    };
  }

  try {
    const result = await decidePollRecord(
      hashToken(parsed.data.adminToken),
      parsed.data.shopId,
      new Date(),
    );
    if (result === "not_found") return { ok: false, error: NOT_FOUND_ERROR };
    if (result === "not_candidate") {
      return {
        ok: false,
        error: { code: "VALIDATION", message: "決定するお店を選んでください" },
      };
    }
    if (result === "invalid_state") {
      return { ok: false, error: INVALID_STATE_ERROR };
    }
    return { ok: true, data: null };
  } catch (error) {
    console.error(
      "決定で想定外のエラーが発生しました",
      error instanceof Error ? error.name : "unknown",
    );
    return { ok: false, error: UNEXPECTED_ERROR };
  }
}
