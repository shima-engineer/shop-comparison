import type { TimeBand } from "@/features/poll/domain/timeBands";

// 集計に使う回答。名前は含めない（各人の選択内容と名前を組にしない。AC7-5）
export type TallyAnswer = {
  shopId: string;
  timeBand: TimeBand;
};

export type ShopVotes = {
  shopId: string;
  // 候補の順（1始まり）。店舗情報を取得できないときの「候補1」の表示にも使う
  position: number;
  votes: number;
  isTied: boolean;
};

// 店ごとの票数（SP7）。票数の多い順、同数は候補の順。1票以上で同数の店に「同票」を付ける（AC7-1）
export function countVotes(
  shopIds: string[],
  answers: TallyAnswer[],
): ShopVotes[] {
  const votesByShop = new Map<string, number>();
  for (const answer of answers) {
    votesByShop.set(answer.shopId, (votesByShop.get(answer.shopId) ?? 0) + 1);
  }
  const counted = shopIds.map((shopId, index) => ({
    shopId,
    position: index + 1,
    votes: votesByShop.get(shopId) ?? 0,
  }));
  return counted
    .map((shop) => ({
      ...shop,
      isTied:
        shop.votes > 0 &&
        counted.some(
          (other) => other.shopId !== shop.shopId && other.votes === shop.votes,
        ),
    }))
    .sort((a, b) => b.votes - a.votes || a.position - b.position);
}

// 時間帯の5区分それぞれの人数（SP7）
export function countTimeBands(
  answers: TallyAnswer[],
): Record<TimeBand, number> {
  const counts: Record<TimeBand, number> = {
    LUNCH_ONLY: 0,
    PREFER_LUNCH: 0,
    EITHER: 0,
    PREFER_DINNER: 0,
    DINNER_ONLY: 0,
  };
  for (const answer of answers) counts[answer.timeBand] += 1;
  return counts;
}
