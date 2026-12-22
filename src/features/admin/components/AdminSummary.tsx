import {
  answerCountText,
  pollStateLabels,
} from "@/features/poll/domain/pollState";
import type { AdminPoll } from "../queries";
import { RefreshButton } from "./RefreshButton";

type Props = {
  poll: AdminPoll;
};

// SC-04 ①概要: タイトル・状態・回答人数・「更新」と最終更新時刻
export function AdminSummary({ poll }: Props) {
  return (
    <div className="space-y-2">
      <h1 className="text-lg font-bold">{poll.title}</h1>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="rounded border px-2 py-0.5">
          {pollStateLabels[poll.state]}
        </span>
        <span>
          {answerCountText(poll.answerCount, poll.expectedParticipants)}
        </span>
        <span className="ml-auto flex items-center gap-2">
          <span className="text-xs text-muted-foreground">
            {poll.updatedTime} 更新
          </span>
          <RefreshButton />
        </span>
      </div>
    </div>
  );
}
