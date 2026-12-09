// 時間帯の5択（SP6）。値はDBの TimeBand と同じ
export const timeBands = [
  "LUNCH_ONLY",
  "PREFER_LUNCH",
  "EITHER",
  "PREFER_DINNER",
  "DINNER_ONLY",
] as const;

export type TimeBand = (typeof timeBands)[number];

export const timeBandLabels: Record<TimeBand, string> = {
  LUNCH_ONLY: "昼しか行けない",
  PREFER_LUNCH: "昼がいい",
  EITHER: "どちらでもいい",
  PREFER_DINNER: "夜がいい",
  DINNER_ONLY: "夜しか行けない",
};
