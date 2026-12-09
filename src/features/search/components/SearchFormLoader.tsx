import { connection } from "next/server";
import { getSearchMasters } from "../queries";
import { MastersError } from "./MastersError";
import { ShopSearch } from "./ShopSearch";

// マスタの取得には実行時の環境変数が必要なため、ビルド時ではなくリクエスト時に描画する
export async function SearchFormLoader() {
  await connection();
  const result = await getSearchMasters();
  if (!result.ok) return <MastersError />;
  return <ShopSearch masters={result.masters} />;
}
