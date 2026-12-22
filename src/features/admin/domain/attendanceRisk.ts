import type { TimeBand } from "@/features/poll/domain/timeBands";
import type { OpeningStatus } from "@/features/shop/domain/judgeOpening";

export type ShopOpening = {
  lunch: OpeningStatus;
  night: OpeningStatus;
};

// 参加できない可能性がある人数（SP7）。時間帯の「制約」（しか行けない）だけを使い、「希望」（がいい）は数えない（AC7-2・AC7-3）
export function attendanceRisks(
  timeBandCounts: Record<TimeBand, number>,
  opening: ShopOpening,
): string[] {
  const lunchOnly = timeBandCounts.LUNCH_ONLY;
  const dinnerOnly = timeBandCounts.DINNER_ONLY;
  const risks: string[] = [];

  if (lunchOnly > 0 && opening.lunch === "closed") {
    risks.push(`昼しか行けない${lunchOnly}人が参加できない可能性`);
  }
  if (lunchOnly > 0 && opening.lunch === "unknown") {
    risks.push(
      `昼営業が未確認のため、昼しか行けない${lunchOnly}人が参加できるか不明`,
    );
  }
  if (dinnerOnly > 0 && opening.night === "closed") {
    risks.push(`夜しか行けない${dinnerOnly}人が参加できない可能性`);
  }
  if (dinnerOnly > 0 && opening.night === "unknown") {
    risks.push(
      `夜営業が未確認のため、夜しか行けない${dinnerOnly}人が参加できるか不明`,
    );
  }
  return risks;
}

// 「昼しか行けない」と「夜しか行けない」が両方1人以上いると、どちらかの時間帯では全員がそろわない（AC7-4）
export function hasLunchOnlyAndDinnerOnly(
  timeBandCounts: Record<TimeBand, number>,
): boolean {
  return timeBandCounts.LUNCH_ONLY > 0 && timeBandCounts.DINNER_ONLY > 0;
}
