// 最終更新時刻（SC-04 概要）。サーバーの時刻帯に関係なく日本時間で表示する
const formatter = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function formatUpdatedTime(date: Date): string {
  return formatter.format(date);
}
