import "server-only";
import { connection } from "next/server";
import { cache } from "react";
import {
  toCandidateShops,
  type CandidateShop,
} from "@/features/shop/domain/candidateShop";
import { getServerEnv } from "@/lib/env";
import { getShopsByIds, HotpepperError } from "@/server/hotpepper";
import { findParticipantPoll } from "@/server/polls/findPoll";
import { toPollState, type PollState } from "./domain/pollState";
import { pollIdSchema } from "./schema";

// 参加者用URLの画面（SC-03・SC-05）に渡す投票ページ。票数・回答者名は含めない（AC4-4・AC6-5）
export type ParticipantPoll = {
  pollId: string;
  // 参加者に共有するURL（作成完了画面の依頼文に使う）
  pollUrl: string;
  title: string;
  state: PollState;
  answerCount: number;
  expectedParticipants: number | null;
  shopIds: string[];
  // 作成時の順。店舗情報を取得できなかった（API障害）場合は null
  shops: CandidateShop[] | null;
  decidedShopId: string | null;
};

// 存在しない・期限切れ・形式が違う投票IDは null（呼び出し側で「ページが見つかりません」にする）。
// メタデータと画面で同じリクエスト内の取得を1回にまとめる（店舗情報はキャッシュしない。tech-stack.md T1）
export const getParticipantPoll = cache(
  async (pollIdInput: string): Promise<ParticipantPoll | null> => {
    // 現在時刻・DBの値はリクエストごとに異なるため、事前描画せずリクエスト時に取得する
    await connection();
    const parsed = pollIdSchema.safeParse(pollIdInput);
    if (!parsed.success) return null;

    const poll = await findParticipantPoll(parsed.data, new Date());
    if (!poll) return null;

    return {
      pollId: parsed.data,
      pollUrl: new URL(
        `/p/${parsed.data}`,
        getServerEnv().APP_BASE_URL,
      ).toString(),
      title: poll.title,
      state: toPollState(poll.status, poll.decidedShopId),
      answerCount: poll.answerCount,
      expectedParticipants: poll.expectedParticipants,
      shopIds: poll.shopIds,
      shops: await getCandidateShops(poll.shopIds),
      decidedShopId: poll.decidedShopId,
    };
  },
);

// 店舗情報が取得できなくても、投票ページ自体は表示してエラーと再試行を出す（SP6）
async function getCandidateShops(
  shopIds: string[],
): Promise<CandidateShop[] | null> {
  try {
    return toCandidateShops(shopIds, await getShopsByIds(shopIds));
  } catch (error) {
    if (!(error instanceof HotpepperError)) throw error;
    // HotpepperError のメッセージにはAPIキー等の秘密情報を含めていない（src/server/hotpepper/client.ts）
    console.error("投票ページの店舗情報を取得できませんでした", error.kind);
    return null;
  }
}
