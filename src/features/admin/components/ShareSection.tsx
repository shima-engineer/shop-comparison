import { ShareTextBox } from "@/features/share/components/ShareTextBox";
import { buildInvitationText } from "@/features/share/domain/invitationText";
import type { AdminPoll } from "../queries";

type Props = {
  poll: AdminPoll;
};

// SC-04 ⑦参加者に共有: 参加者用URLと依頼文（SP5）。管理URLは含めない
export function ShareSection({ poll }: Props) {
  return (
    <section aria-labelledby="share-heading" className="space-y-3">
      <h2 id="share-heading" className="font-bold">
        参加者に共有
      </h2>
      <p className="text-sm break-all">{poll.pollUrl}</p>
      {poll.shops ? (
        <ShareTextBox
          label="投票の依頼文"
          initialText={buildInvitationText({
            title: poll.title,
            // 掲載終了などで取得できない店舗は依頼文に含めない。並びは候補の順を保つ
            shops: poll.shops.flatMap((shop) =>
              shop.status === "available" ? [shop.card] : [],
            ),
            pollUrl: poll.pollUrl,
          })}
        />
      ) : null}
    </section>
  );
}
