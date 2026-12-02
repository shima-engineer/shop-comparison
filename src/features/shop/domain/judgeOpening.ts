// 昼・夜の営業の判定（SP2）。表示（toShopCardView）と、幹事向け集計の参加可否判定（SP7）の両方で使う。
export type OpeningStatus = "open" | "closed" | "unknown";

// 17:00より後まで営業している時間帯があれば「夜営業あり」とする（SP2 夜営業の判定ルール）
const NIGHT_BOUNDARY_MINUTES = 17 * 60;

const TIME_RANGE_PATTERN =
  /(\d{1,2}):(\d{2})\s*[～〜~\-－]\s*(翌)?(\d{1,2}):(\d{2})/g;
// 「料理L.O. 22:00」など括弧内の時刻を営業時間と誤認しないよう、先に取り除く
const PARENTHESES_PATTERN = /[（(][^（）()]*[）)]/g;

type TimeRange = {
  startMinutes: number;
  endMinutes: number;
  endsNextDay: boolean;
};

function extractTimeRanges(openingText: string): TimeRange[] {
  const withoutParentheses = openingText.replace(PARENTHESES_PATTERN, " ");
  return [...withoutParentheses.matchAll(TIME_RANGE_PATTERN)].map((match) => {
    const [
      ,
      startHour = "0",
      startMinute = "0",
      nextDay,
      endHour = "0",
      endMinute = "0",
    ] = match;
    return {
      startMinutes: Number(startHour) * 60 + Number(startMinute),
      endMinutes: Number(endHour) * 60 + Number(endMinute),
      endsNextDay: nextDay !== undefined,
    };
  });
}

function isNightRange({
  startMinutes,
  endMinutes,
  endsNextDay,
}: TimeRange): boolean {
  return (
    endsNextDay ||
    startMinutes >= NIGHT_BOUNDARY_MINUTES ||
    endMinutes > NIGHT_BOUNDARY_MINUTES ||
    // 終了が開始より前（例: 18:00～2:00）は日付をまたぐ営業
    endMinutes < startMinutes
  );
}

export function judgeNightOpening(openingText: string | null): OpeningStatus {
  if (!openingText) return "unknown";
  const ranges = extractTimeRanges(openingText);
  if (ranges.length === 0) return "unknown";
  return ranges.some(isNightRange) ? "open" : "closed";
}

export function judgeLunchOpening(lunch: string | null): OpeningStatus {
  if (lunch === "あり") return "open";
  if (lunch === "なし") return "closed";
  return "unknown";
}
