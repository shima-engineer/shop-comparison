import { decidePoll } from "../actions";
import type { ShopTally } from "../queries";
import { ConfirmActionButton } from "./ConfirmActionButton";

type Props = {
  adminToken: string;
  tally: ShopTally;
  isDecided: boolean;
};

// SC-04 ④各店の「このお店に決定」。決定後は「この店に決め直す」（SP7。票数1位以外も選べる）
export function DecideShopButton({ adminToken, tally, isDecided }: Props) {
  const shopName = tally.card?.name ?? `候補${tally.position}`;

  return (
    <ConfirmActionButton
      label={isDecided ? "この店に決め直す" : "このお店に決定"}
      title={`${shopName}に決定しますか？`}
      description={`${shopName}に決定します。受付中の場合は同時に締め切ります`}
      confirmLabel="決定する"
      successMessage={`${shopName}に決定しました`}
      action={decidePoll}
      input={{ adminToken, shopId: tally.shopId }}
    />
  );
}
