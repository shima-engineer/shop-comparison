import { connection } from "next/server";
import { getSearchMasters } from "../queries";
import { MastersError } from "./MastersError";
import type { CardAction } from "./SearchResults";
import { ShopSearch } from "./ShopSearch";

type Props = {
  // ブラウザ側の部品を渡す（各カードの下に差し込む。SearchResults 参照）
  cardAction?: CardAction;
};

// マスタの取得には実行時の環境変数が必要なため、ビルド時ではなくリクエスト時に描画する
export async function SearchFormLoader({ cardAction }: Props) {
  await connection();
  const result = await getSearchMasters();
  if (!result.ok) return <MastersError />;
  return <ShopSearch masters={result.masters} cardAction={cardAction} />;
}
