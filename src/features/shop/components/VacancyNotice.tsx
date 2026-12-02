type Props = {
  // list: 店舗カードの一覧の上部に1回だけ表示する／shop: 決定店など単独のカードに表示する（SP2・AC2-3）
  scope: "list" | "shop";
};

export function VacancyNotice({ scope }: Props) {
  return (
    <p className="rounded border border-dashed px-2 py-1 text-xs">
      {scope === "list"
        ? "空席・予約はすべて未確認です。お店にご確認ください"
        : "空席・予約: 未確認（お店にご確認ください）"}
    </p>
  );
}
