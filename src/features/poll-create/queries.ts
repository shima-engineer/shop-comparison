import "server-only";
import { connection } from "next/server";
import { toShopCardView } from "@/features/shop/domain/toShopCardView";
import { buildInvitationText } from "@/features/share/domain/invitationText";
import { getServerEnv } from "@/lib/env";
import { getShopsByIds } from "@/server/hotpepper";
import { findActivePoll } from "@/server/polls/findPoll";
import { pollIdSchema } from "./schema";

export type CreatedPoll = {
  pollId: string;
  title: string;
  invitationText: string;
};

// SC-03 の依頼文の材料。店舗情報は保存していないため、表示のたびにAPIから取得する（tech-stack.md T1）。
// 存在しない・期限切れの投票IDは null（呼び出し側で「ページが見つかりません」にする）
export async function getCreatedPoll(
  pollIdInput: string,
): Promise<CreatedPoll | null> {
  // 現在時刻・DBの値はリクエストごとに異なるため、事前描画せずリクエスト時に取得する
  await connection();
  const parsed = pollIdSchema.safeParse(pollIdInput);
  if (!parsed.success) return null;
  const pollId = parsed.data;

  const poll = await findActivePoll(pollId, new Date());
  if (!poll) return null;

  // 掲載終了などで取得できない店舗は依頼文に含めない。並びは候補の順を保つ
  const shops = await getShopsByIds(poll.shopIds);
  const byId = new Map(shops.map((shop) => [shop.id, shop]));
  const cards = poll.shopIds.flatMap((shopId) => {
    const shop = byId.get(shopId);
    return shop ? [toShopCardView(shop)] : [];
  });

  const pollUrl = new URL(`/p/${pollId}`, getServerEnv().APP_BASE_URL);
  return {
    pollId,
    title: poll.title,
    invitationText: buildInvitationText({
      title: poll.title,
      shops: cards,
      pollUrl: pollUrl.toString(),
    }),
  };
}
