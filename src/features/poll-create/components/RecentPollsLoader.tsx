import { getRecentPolls } from "../queries";
import { RecentPolls } from "./RecentPolls";

export async function RecentPollsLoader() {
  const polls = await getRecentPolls();
  return <RecentPolls polls={polls} />;
}
