import type { Shop } from "@/lib/shop";
import { buildGoogleMapsSearchUrl } from "./googleMapsUrl";
import {
  judgeLunchOpening,
  judgeNightOpening,
  type OpeningStatus,
} from "./judgeOpening";

// 判断に関わる項目は、値がなくても項目を消さずに「未確認」と表示する（SP2 表示ルール）
export type CardValue =
  { kind: "value"; text: string } | { kind: "unconfirmed" };

export type ShopCardView = {
  id: string;
  name: string;
  photoUrl: string | null;
  // 補足的な項目は、値がなければ null（表示しない）
  genre: string | null;
  station: string | null;
  access: string | null;
  budget: CardValue;
  nonSmoking: CardValue;
  lunch: CardValue;
  night: CardValue;
  course: CardValue;
  privateRoom: CardValue;
  freeDrink: CardValue;
  openingHours: CardValue;
  holidays: CardValue;
  pageUrl: string | null;
  googleMapsUrl: string;
};

const unconfirmed: CardValue = { kind: "unconfirmed" };

// 表示用の文字列（未確認の項目は「未確認」）
export function cardValueText(cardValue: CardValue): string {
  return cardValue.kind === "value" ? cardValue.text : "未確認";
}
const value = (text: string): CardValue => ({ kind: "value", text });
const textOrUnconfirmed = (text: string | null): CardValue =>
  text ? value(text) : unconfirmed;

// 「3001～4000円」→「3,001〜4,000円」
function formatBudget(budget: Shop["budget"]): CardValue {
  const name = budget?.name;
  if (!name) return unconfirmed;
  const withSeparators = name.replace(/\d{4,}/g, (digits) =>
    Number(digits).toLocaleString("ja-JP"),
  );
  return value(withSeparators.replace(/[～~]/g, "〜"));
}

function formatStation(stationName: string | null): string | null {
  if (!stationName) return null;
  return stationName.endsWith("駅") ? stationName : `${stationName}駅`;
}

function formatOpening(status: OpeningStatus, isEstimate: boolean): CardValue {
  // 夜営業は営業時間の文章からの独自判定のため「（目安）」を付ける（tech-stack.md T1 規約対応）
  const suffix = isEstimate ? "（目安）" : "";
  if (status === "open") return value(`○${suffix}`);
  if (status === "closed") return value(`✕${suffix}`);
  return unconfirmed;
}

function formatCourse(course: string | null): CardValue {
  if (course === "あり") return value("コースあり（コースのみかは未確認）");
  if (course === "なし") return value("コースなし");
  return unconfirmed;
}

// 「あり ：2名～8名の半個室」のような宣伝文は表示せず、先頭の「あり／なし」だけを使う
function availabilityPrefix(text: string | null): CardValue {
  if (text?.startsWith("あり")) return value("あり");
  if (text?.startsWith("なし")) return value("なし");
  return unconfirmed;
}

export function toShopCardView(shop: Shop): ShopCardView {
  return {
    id: shop.id,
    name: shop.name,
    photoUrl: shop.photoUrl,
    genre: shop.genreName,
    station: formatStation(shop.stationName),
    access: shop.access,
    budget: formatBudget(shop.budget),
    nonSmoking: textOrUnconfirmed(shop.nonSmoking),
    lunch: formatOpening(judgeLunchOpening(shop.lunch), false),
    night: formatOpening(judgeNightOpening(shop.open), true),
    course: formatCourse(shop.course),
    privateRoom: availabilityPrefix(shop.privateRoom),
    freeDrink: availabilityPrefix(shop.freeDrink),
    openingHours: textOrUnconfirmed(shop.open),
    holidays: textOrUnconfirmed(shop.close),
    pageUrl: shop.pageUrl,
    googleMapsUrl: buildGoogleMapsSearchUrl(shop.name, shop.address),
  };
}
