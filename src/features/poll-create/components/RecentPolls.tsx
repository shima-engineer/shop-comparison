import Link from "next/link";
import { pollStateLabels } from "@/features/poll/domain/pollState";
import type { RecentPoll } from "../queries";

type Props = {
  polls: RecentPoll[];
};

// SC-01 ②最近作った投票 → SC-04。該当がないときは呼び出し側で表示しない
export function RecentPolls({ polls }: Props) {
  return (
    <section aria-labelledby="recent-polls-heading" className="space-y-2">
      <h2 id="recent-polls-heading" className="text-sm font-bold">
        最近作った投票
      </h2>
      <ul className="divide-y rounded-md border">
        {polls.map((poll) => (
          <li key={poll.adminPath}>
            <Link
              href={poll.adminPath}
              className="flex items-center gap-2 p-3 text-sm"
            >
              <span className="min-w-0 flex-1 truncate font-medium">
                {poll.title}
              </span>
              <span className="shrink-0 rounded border px-1.5 py-0.5 text-xs">
                {pollStateLabels[poll.state]}
              </span>
              <span aria-hidden="true">›</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
