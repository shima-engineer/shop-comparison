import { getRecentPolls } from "../queries";
import { RecentPolls } from "./RecentPolls";

// この端末で作った投票ページがある場合のみ表示する（画面設計 SC-01）
export async function RecentPollsLoader() {
  const polls = await getRecentPolls();
  if (polls.length === 0) return null;
  return <RecentPolls polls={polls} />;
}
