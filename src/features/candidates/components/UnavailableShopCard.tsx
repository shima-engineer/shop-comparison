import type { ReactNode } from "react";

type Props = {
  message: string;
  // 「候補から外す」など、カードの操作部分
  children?: ReactNode;
};

// 店舗情報を表示できない候補のカード。店名も保存していないため、店名なしで表示する（SP3・SC-02）
export function UnavailableShopCard({ message, children }: Props) {
  return (
    <article
      className="space-y-2 rounded-lg border border-dashed p-3"
      aria-label="店舗情報を表示できないお店"
    >
      <p className="text-sm">{message}</p>
      {children}
    </article>
  );
}
