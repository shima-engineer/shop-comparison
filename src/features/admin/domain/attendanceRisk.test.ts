import { describe, expect, it } from "vitest";
import type { TimeBand } from "@/features/poll/domain/timeBands";
import { attendanceRisks, hasLunchOnlyAndDinnerOnly } from "./attendanceRisk";

function counts(override: Partial<Record<TimeBand, number>>) {
  return {
    LUNCH_ONLY: 0,
    PREFER_LUNCH: 0,
    EITHER: 0,
    PREFER_DINNER: 0,
    DINNER_ONLY: 0,
    ...override,
  };
}

describe("attendanceRisks（参加できない可能性）", () => {
  it("AC7-2 昼しか行けない2人、昼✕の店に「昼しか行けない2人が参加できない可能性」", () => {
    expect(
      attendanceRisks(counts({ LUNCH_ONLY: 2 }), {
        lunch: "closed",
        night: "open",
      }),
    ).toEqual(["昼しか行けない2人が参加できない可能性"]);
  });

  it("AC7-3 「昼がいい」「夜がいい」の人は数えない", () => {
    expect(
      attendanceRisks(counts({ PREFER_LUNCH: 3, PREFER_DINNER: 2 }), {
        lunch: "closed",
        night: "closed",
      }),
    ).toEqual([]);
  });

  it("昼営業が未確認なら、昼しか行けない人が参加できるか不明と表示する", () => {
    expect(
      attendanceRisks(counts({ LUNCH_ONLY: 1 }), {
        lunch: "unknown",
        night: "open",
      }),
    ).toEqual(["昼営業が未確認のため、昼しか行けない1人が参加できるか不明"]);
  });

  it("夜✕・夜未確認の店では、夜しか行けない人について表示する", () => {
    expect(
      attendanceRisks(counts({ DINNER_ONLY: 3 }), {
        lunch: "open",
        night: "closed",
      }),
    ).toEqual(["夜しか行けない3人が参加できない可能性"]);
    expect(
      attendanceRisks(counts({ DINNER_ONLY: 1 }), {
        lunch: "open",
        night: "unknown",
      }),
    ).toEqual(["夜営業が未確認のため、夜しか行けない1人が参加できるか不明"]);
  });

  it("昼・夜とも該当すれば両方を表示する", () => {
    expect(
      attendanceRisks(counts({ LUNCH_ONLY: 1, DINNER_ONLY: 2 }), {
        lunch: "closed",
        night: "unknown",
      }),
    ).toEqual([
      "昼しか行けない1人が参加できない可能性",
      "夜営業が未確認のため、夜しか行けない2人が参加できるか不明",
    ]);
  });

  it("営業している時間帯なら表示しない", () => {
    expect(
      attendanceRisks(counts({ LUNCH_ONLY: 1, DINNER_ONLY: 1 }), {
        lunch: "open",
        night: "open",
      }),
    ).toEqual([]);
  });
});

describe("hasLunchOnlyAndDinnerOnly（昼しか・夜しかが両方いるか）", () => {
  it("AC7-4 両方1人以上いるときだけ true", () => {
    expect(
      hasLunchOnlyAndDinnerOnly(counts({ LUNCH_ONLY: 1, DINNER_ONLY: 1 })),
    ).toBe(true);
    expect(hasLunchOnlyAndDinnerOnly(counts({ LUNCH_ONLY: 2 }))).toBe(false);
    expect(hasLunchOnlyAndDinnerOnly(counts({ DINNER_ONLY: 2 }))).toBe(false);
  });
});
