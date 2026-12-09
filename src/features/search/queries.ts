import "server-only";
import type { ShopMasters } from "@/lib/shop";
import { getMasters } from "@/server/hotpepper";

export type SearchMastersResult =
  { ok: true; masters: ShopMasters } | { ok: false };

// マスタが取れない場合は検索フォームの代わりにエラーを表示する（SP1）
export async function getSearchMasters(): Promise<SearchMastersResult> {
  try {
    return { ok: true, masters: await getMasters() };
  } catch (error) {
    // HotpepperError のメッセージにはAPIキー等の秘密情報を含めていない（src/server/hotpepper/client.ts）
    console.error(
      "検索条件のマスタを取得できませんでした",
      error instanceof Error ? error.message : error,
    );
    return { ok: false };
  }
}
