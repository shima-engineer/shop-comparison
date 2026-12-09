import {
  answerCountText,
  pollStateLabels,
} from "@/features/poll/domain/pollState";
import type { ParticipantPoll } from "@/features/poll/queries";

type Props = {
  poll: ParticipantPoll;
};

// SC-05 ①概要: タイトル・状態・回答人数（SP6）
export function PollSummary({ poll }: Props) {
  return (
    <div className="space-y-1">
      <h1 className="text-lg font-bold">{poll.title}</h1>
      <p className="flex items-center gap-3 text-sm">
        <span className="rounded border px-2 py-0.5">
          {pollStateLabels[poll.state]}
        </span>
        <span>
          {answerCountText(poll.answerCount, poll.expectedParticipants)}
        </span>
      </p>
    </div>
  );
}
