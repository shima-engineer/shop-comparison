import "server-only";
import { connection } from "next/server";
import { pollIdSchema } from "@/features/poll/schema";
import { hashToken } from "@/server/auth/tokens";
import { readVoterToken } from "@/server/auth/voterTokenCookie";
import { findOwnAnswer } from "@/server/polls/findOwnAnswer";
import type { TimeBand } from "@/features/poll/domain/timeBands";

// このブラウザで投票した本人の回答（SC-05「投票済み」）。他の回答者の情報・票数は含めない（AC6-5）
export type OwnAnswer = {
  shopId: string;
  timeBand: TimeBand;
  nickname: string;
};

// Cookie の回答者トークンをハッシュ化して照合する。未回答・別のブラウザでは null（AC6-4）
export async function getOwnAnswer(
  pollIdInput: string,
): Promise<OwnAnswer | null> {
  await connection();
  const parsed = pollIdSchema.safeParse(pollIdInput);
  if (!parsed.success) return null;

  const voterToken = await readVoterToken();
  if (!voterToken) return null;

  return findOwnAnswer(parsed.data, hashToken(voterToken), new Date());
}
