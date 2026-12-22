import type { PollState } from "@/features/poll/domain/pollState";
import { closePoll, reopenPoll } from "../actions";
import { ConfirmActionButton } from "./ConfirmActionButton";

type Props = {
  adminToken: string;
  state: PollState;
};

// SC-04 ⑧受付: 受付中は「受付を締め切る」、締切（決定前）は「受付を再開する」。決定後は表示しない（SP7）
export function ReceptionSection({ adminToken, state }: Props) {
  if (state === "decided") return null;

  return (
    <section aria-labelledby="reception-heading" className="space-y-3">
      <h2 id="reception-heading" className="font-bold">
        受付
      </h2>
      {state === "open" ? (
        <ConfirmActionButton
          label="受付を締め切る"
          title="受付を締め切りますか？"
          description="参加者は投票・変更ができなくなります。決定前なら再開できます。"
          confirmLabel="締め切る"
          successMessage="受付を締め切りました"
          action={closePoll}
          input={{ adminToken }}
          variant="outline"
        />
      ) : (
        <ConfirmActionButton
          label="受付を再開する"
          title="受付を再開しますか？"
          description="参加者は再び投票・変更できるようになります。"
          confirmLabel="再開する"
          successMessage="受付を再開しました"
          action={reopenPoll}
          input={{ adminToken }}
          variant="outline"
        />
      )}
    </section>
  );
}
