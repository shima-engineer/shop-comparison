import "server-only";
import { getDb } from "./db";

export type CleanupResult = {
  deletedPolls: number;
  deletedCreationLogs: number;
};

// 期限切れの投票ページ（候補・回答・決定は外部キーの CASCADE で一緒に消える）と、作成回数の制限に使い終えた作成記録を削除する。
// 利用イベントは個人情報を含まないため削除しない（database.md 10章）
export async function deleteExpiredData(now: Date): Promise<CleanupResult> {
  const [polls, creationLogs] = await getDb().$transaction([
    getDb().poll.deleteMany({ where: { expiresAt: { lt: now } } }),
    getDb().pollCreationLog.deleteMany({
      where: { createdAt: { lt: new Date(now.getTime() - 60 * 60 * 1000) } },
    }),
  ]);
  return {
    deletedPolls: polls.count,
    deletedCreationLogs: creationLogs.count,
  };
}
