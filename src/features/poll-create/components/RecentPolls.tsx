import type { PollState } from "@/features/poll/domain/pollState";
import type { RecentPoll } from "../queries";

type Props = {
  polls: RecentPoll[];
};

const stateLabels: Record<PollState, string> = {
  open: "受付中",
  closed: "締切",
  decided: "決定済み",
};

// SC-01 ②最近作った投票（この端末で作った投票ページがある場合のみ）→ SC-04
export function RecentPolls({ polls }: Props) {
  if (polls.length === 0) return null;

  return (
    <section aria-labelledby="recent-polls-heading" className="space-y-2">
      <h2 id="recent-polls-heading" className="text-sm font-bold">
        最近作った投票
      </h2>
      <ul className="divide-y rounded-md border">
        {polls.map((poll) => (
          <li key={poll.adminUrl}>
            <a
              href={poll.adminUrl}
              className="flex items-center gap-2 p-3 text-sm"
            >
              <span className="min-w-0 flex-1 truncate font-medium">
                {poll.title}
              </span>
              <span className="shrink-0 rounded border px-1.5 py-0.5 text-xs">
                {stateLabels[poll.state]}
              </span>
              <span aria-hidden="true">›</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
