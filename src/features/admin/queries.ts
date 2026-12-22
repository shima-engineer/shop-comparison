import "server-only";
import { connection } from "next/server";
import { toPollState, type PollState } from "@/features/poll/domain/pollState";
import type { TimeBand } from "@/features/poll/domain/timeBands";
import {
  toCandidateShops,
  type CandidateShop,
} from "@/features/shop/domain/candidateShop";
import {
  judgeLunchOpening,
  judgeNightOpening,
} from "@/features/shop/domain/judgeOpening";
import {
  toShopCardView,
  type ShopCardView,
} from "@/features/shop/domain/toShopCardView";
import type { Shop } from "@/lib/shop";
import { getServerEnv } from "@/lib/env";
import { hashToken } from "@/server/auth/tokens";
import { getShopsByIds, HotpepperError } from "@/server/hotpepper";
import { findAdminPoll } from "@/server/polls/findAdminPoll";
import {
  attendanceRisks,
  hasLunchOnlyAndDinnerOnly,
} from "./domain/attendanceRisk";
import { sortRespondentNames } from "./domain/respondentNames";
import { countTimeBands, countVotes } from "./domain/tally";
import { formatUpdatedTime } from "./domain/updatedTime";
import { adminTokenSchema } from "./schema";

// お店ごとの集計の1行。店舗情報を取得できない（API障害・掲載終了）ときは card が null
export type ShopTally = {
  shopId: string;
  position: number;
  votes: number;
  isTied: boolean;
  card: ShopCardView | null;
  risks: string[];
};

// 管理画面（SC-04）に渡す集計。各人の選択内容・ハッシュ値は含めない（AC7-5）
export type AdminPoll = {
  pollId: string;
  pollUrl: string;
  title: string;
  state: PollState;
  answerCount: number;
  expectedParticipants: number | null;
  decidedShopId: string | null;
  // 依頼文用の候補（作成時の順）。店舗情報を取得できなかった（API障害）場合は null
  shops: CandidateShop[] | null;
  shopTallies: ShopTally[];
  timeBandCounts: Record<TimeBand, number>;
  hasLunchOnlyAndDinnerOnly: boolean;
  respondentNames: string[];
  updatedTime: string;
};

// 管理トークンが一致しない・期限切れ・形式違いはすべて null（呼び出し側で同じ404にし、存在有無を推測させない。architecture.md 3.1）
export async function getAdminPoll(
  adminTokenInput: string,
): Promise<AdminPoll | null> {
  // 集計・現在時刻はリクエストごとに異なるため、事前描画せずリクエスト時に取得する（自動更新はしない。SP7）
  await connection();
  const parsed = adminTokenSchema.safeParse(adminTokenInput);
  if (!parsed.success) return null;

  const now = new Date();
  const poll = await findAdminPoll(hashToken(parsed.data), now);
  if (!poll) return null;

  const shops = await getShops(poll.shopIds);
  const shopsById = new Map(shops?.map((shop) => [shop.id, shop]));
  const candidateShops = shops ? toCandidateShops(poll.shopIds, shops) : null;
  const timeBandCounts = countTimeBands(poll.answers);

  return {
    pollId: poll.pollId,
    pollUrl: new URL(
      `/p/${poll.pollId}`,
      getServerEnv().APP_BASE_URL,
    ).toString(),
    title: poll.title,
    state: toPollState(poll.status, poll.decidedShopId),
    answerCount: poll.answers.length,
    expectedParticipants: poll.expectedParticipants,
    decidedShopId: poll.decidedShopId,
    shops: candidateShops,
    shopTallies: countVotes(poll.shopIds, poll.answers).map((tally) => {
      const shop = shopsById.get(tally.shopId);
      return {
        ...tally,
        card: shop ? toShopCardView(shop) : null,
        // 営業時間が分からない店舗は判定しない（ユーザー承認 #18）
        risks: shop
          ? attendanceRisks(timeBandCounts, {
              lunch: judgeLunchOpening(shop.lunch),
              night: judgeNightOpening(shop.open),
            })
          : [],
      };
    }),
    timeBandCounts,
    hasLunchOnlyAndDinnerOnly: hasLunchOnlyAndDinnerOnly(timeBandCounts),
    respondentNames: sortRespondentNames(poll.nicknames),
    updatedTime: formatUpdatedTime(now),
  };
}

// 店舗情報が取得できなくても集計は表示する（SP7 異常・例外）
async function getShops(shopIds: string[]): Promise<Shop[] | null> {
  try {
    return await getShopsByIds(shopIds);
  } catch (error) {
    if (!(error instanceof HotpepperError)) throw error;
    // HotpepperError のメッセージにはAPIキー等の秘密情報を含めていない（src/server/hotpepper/client.ts）
    console.error("管理画面の店舗情報を取得できませんでした", error.kind);
    return null;
  }
}
