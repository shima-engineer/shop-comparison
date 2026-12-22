import type { ReactNode } from "react";
import type { CandidateShop } from "@/features/shop/domain/candidateShop";
import { timeBandLabels } from "@/features/poll/domain/timeBands";
import type { OwnAnswer as OwnAnswerData } from "../queries";
import { UNAVAILABLE_SHOP_MESSAGE } from "./CandidateShopList";

type Props = {
  // 受付中は「投票済み」、締切後は「あなたの回答」（ワイヤーフレーム sc05b・sc05c）
  label: string;
  answer: OwnAnswerData;
  shops: CandidateShop[] | null;
  // 受付中のみ「変更する」を差し込む
  action?: ReactNode;
};

// SC-05 ③自分の回答（回答済みのみ）。本人の回答だけを表示する（AC6-5）
export function OwnAnswer({ label, answer, shops, action }: Props) {
  const shop = shops?.find((candidate) => candidate.shopId === answer.shopId);
  const shopName =
    shop?.status === "available" ? shop.card.name : UNAVAILABLE_SHOP_MESSAGE;

  return (
    <section
      aria-label="自分の回答"
      className="flex items-center justify-between gap-3 rounded-md border p-3"
    >
      <p className="text-sm">
        <span className="font-bold">{label}: </span>
        {shopName}／{timeBandLabels[answer.timeBand]}（{answer.nickname}）
      </p>
      {action}
    </section>
  );
}
