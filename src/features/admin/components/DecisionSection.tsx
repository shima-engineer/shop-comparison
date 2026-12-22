import { ShopsLoadError } from "@/features/poll/components/ShopsLoadError";
import { ShopCard } from "@/features/shop/components/ShopCard";
import { ShareTextBox } from "@/features/share/components/ShareTextBox";
import { buildDecisionText } from "@/features/share/domain/decisionText";
import type { ShopCardView } from "@/features/shop/domain/toShopCardView";
import { ReservationSection } from "./ReservationSection";

type Props = {
  title: string;
  // 店舗情報を取得できない（API障害・掲載終了）ときは null
  card: ShopCardView | null;
};

// SC-04 ②決定（決定済みのみ）: 決定店カード、「予約する」欄（SP8）、決定告知文（SP5）
export function DecisionSection({ title, card }: Props) {
  return (
    <section aria-labelledby="decision-heading" className="space-y-3">
      <h2 id="decision-heading" className="font-bold">
        このお店に決定しました
      </h2>
      {card ? (
        <>
          <ShopCard shop={card} />
          <ReservationSection pageUrl={card.pageUrl} />
          <section
            aria-labelledby="decision-share-heading"
            className="space-y-2"
          >
            <h3 id="decision-share-heading" className="font-bold">
              決定をLINEで知らせる
            </h3>
            {/* 決め直しは画面の再読み込みなしで反映されるため、店が変わったら編集欄を作り直して新しい告知文にする（AC5-6） */}
            <ShareTextBox
              key={card.id}
              label="決定の告知文"
              initialText={buildDecisionText(title, card)}
            />
          </section>
        </>
      ) : (
        // 店名も保存していないため、カード・予約欄・告知文の代わりに再試行を出す（ユーザー承認 #20）
        <ShopsLoadError />
      )}
    </section>
  );
}
