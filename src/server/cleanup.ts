import "server-only";
import { getDb } from "./db";
import { POLL_CREATION_WINDOW_MS } from "./rateLimit";

export type CleanupResult = {
  deletedPolls: number;
  deletedCreationLogs: number;
};

// 期限切れの投票ページ（候補・回答・決定は外部キーの CASCADE で一緒に消える）と、作成回数の制限に使い終えた作成記録を削除する。
// 利用イベントは個人情報を含まないため削除しない（database.md 10章）
export async function deleteExpiredData(now: Date): Promise<CleanupResult> {
  const [polls, creationLogs] = await getDb().$transaction([
    // 読み取り時は expires_at > now を存在とみなすため、その補集合（期限ちょうどを含む）を削除する（database.md 10章）
    getDb().poll.deleteMany({ where: { expiresAt: { lte: now } } }),
    getDb().pollCreationLog.deleteMany({
      where: {
        createdAt: { lt: new Date(now.getTime() - POLL_CREATION_WINDOW_MS) },
      },
    }),
  ]);
  return {
    deletedPolls: polls.count,
    deletedCreationLogs: creationLogs.count,
  };
}
