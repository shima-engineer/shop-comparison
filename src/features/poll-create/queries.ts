import "server-only";
import { connection } from "next/server";
import { toPollState, type PollState } from "@/features/poll/domain/pollState";
import { readAdminTokens } from "@/server/auth/adminTokensCookie";
import { hashToken } from "@/server/auth/tokens";
import { findRecentPolls } from "@/server/polls/findRecentPolls";

// SC-01「最近作った投票」の1行。回答数などは含めない（画面設計 SC-01）
export type RecentPoll = {
  title: string;
  state: PollState;
  // 同じサイト内の画面遷移にするため、ドメインを含まないパス
  adminPath: string;
};

// この端末の HttpOnly Cookie にある管理トークンから、期限内の投票ページを返す（SP4・architecture.md 7章）
export async function getRecentPolls(): Promise<RecentPoll[]> {
  // Cookie と現在時刻によって結果が変わるため、リクエスト時に取得する
  await connection();
  const tokens = await readAdminTokens();
  if (tokens.length === 0) return [];

  try {
    const tokensByHash = new Map(
      tokens.map((token) => [hashToken(token), token]),
    );
    const polls = await findRecentPolls([...tokensByHash.keys()], new Date());
    const pollsByHash = new Map(
      polls.map((poll) => [poll.adminTokenHash, poll]),
    );
    // Cookie は古い順に並ぶため、逆順にして新しく作ったものを上にする（ユーザー承認 #21）
    return tokens.toReversed().flatMap((token) => {
      const poll = pollsByHash.get(hashToken(token));
      if (!poll) return [];
      return [
        {
          title: poll.title,
          state: toPollState(poll.status, poll.decidedShopId),
          adminPath: `/admin/${token}`,
        },
      ];
    });
  } catch (error) {
    // 一覧は補助的な表示のため、取得できなくても検索は使えるようにする。トークンはログに出さない（CLAUDE.md 9章）
    console.error(
      "最近作った投票を取得できませんでした",
      error instanceof Error ? error.name : "unknown",
    );
    return [];
  }
}
