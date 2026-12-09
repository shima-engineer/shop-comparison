import { connection } from "next/server";
import { getSearchMasters } from "../queries";
import { MastersError } from "./MastersError";
import { SearchForm } from "./SearchForm";

// マスタの取得には実行時の環境変数が必要なため、ビルド時ではなくリクエスト時に描画する
export async function SearchFormLoader() {
  await connection();
  const result = await getSearchMasters();
  if (!result.ok) return <MastersError />;
  return <SearchForm masters={result.masters} />;
}
