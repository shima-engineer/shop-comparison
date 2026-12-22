"use server";

import type { ActionError, ActionResult } from "@/lib/actionResult";
import { hashToken } from "@/server/auth/tokens";
import {
  closePoll as closePollRecord,
  decidePoll as decidePollRecord,
  reopenPoll as reopenPollRecord,
  type DecidePollResult,
  type PollStatusResult,
} from "@/server/polls/updatePollStatus";
import { decidePollInputSchema, pollStatusInputSchema } from "./schema";

type FailureResult = Exclude<PollStatusResult | DecidePollResult, "updated">;

const FAILURES: Record<FailureResult, ActionError> = {
  // 管理トークンの不一致・形式違い・期限切れは同じ扱いにし、存在有無を推測させない（architecture.md 3.1・AC7-8）
  not_found: {
    code: "NOT_FOUND",
    message: "このページは存在しないか、期限が切れています",
  },
  // 別のタブで既に締め切った等、現在の状態では行えない操作（ユーザー承認 #19）
  invalid_state: {
    code: "VALIDATION",
    message: "現在の状態ではこの操作はできません。画面を更新してください",
  },
  not_candidate: {
    code: "VALIDATION",
    message: "決定するお店を選んでください",
  },
};

// 締切・再開・決定に共通する、結果の変換と想定外のエラーの処理
async function runAdminAction(
  operationName: string,
  update: () => Promise<PollStatusResult | DecidePollResult>,
): Promise<ActionResult<null>> {
  try {
    const result = await update();
    if (result !== "updated") return { ok: false, error: FAILURES[result] };
    return { ok: true, data: null };
  } catch (error) {
    // 管理トークンはログに出さない（CLAUDE.md 9章）
    console.error(
      `${operationName}で想定外のエラーが発生しました`,
      error instanceof Error ? error.name : "unknown",
    );
    return {
      ok: false,
      error: { code: "UNEXPECTED", message: "操作できませんでした" },
    };
  }
}

// SP7 受付を締め切る。管理URL以外（トークン不一致）からの操作は拒否する（AC7-8）
export async function closePoll(input: unknown): Promise<ActionResult<null>> {
  const parsed = pollStatusInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: FAILURES.not_found };
  return runAdminAction("締切", () =>
    closePollRecord(hashToken(parsed.data.adminToken), new Date()),
  );
}

// SP7 受付を再開する（決定前のみ）
export async function reopenPoll(input: unknown): Promise<ActionResult<null>> {
  const parsed = pollStatusInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: FAILURES.not_found };
  return runAdminAction("再開", () =>
    reopenPollRecord(hashToken(parsed.data.adminToken), new Date()),
  );
}

// SP7 このお店に決定（決め直し）。受付中なら同時に締め切る
export async function decidePoll(input: unknown): Promise<ActionResult<null>> {
  const parsed = decidePollInputSchema.safeParse(input);
  if (!parsed.success) {
    // 管理トークンの形式違いは存在しない投票ページと同じ扱いにし、店舗IDの誤りは入力エラーにする
    const isTokenValid = pollStatusInputSchema.safeParse(input).success;
    return {
      ok: false,
      error: isTokenValid ? FAILURES.not_candidate : FAILURES.not_found,
    };
  }
  return runAdminAction("決定", () =>
    decidePollRecord(
      hashToken(parsed.data.adminToken),
      parsed.data.shopId,
      new Date(),
    ),
  );
}
