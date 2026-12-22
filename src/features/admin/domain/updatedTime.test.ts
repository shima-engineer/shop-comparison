import { describe, expect, it } from "vitest";
import { formatUpdatedTime } from "./updatedTime";

describe("formatUpdatedTime（最終更新時刻）", () => {
  it("日本時間の HH:mm で表示する", () => {
    expect(formatUpdatedTime(new Date("2026-12-05T11:15:00Z"))).toBe("20:15");
    expect(formatUpdatedTime(new Date("2026-12-05T15:05:00Z"))).toBe("00:05");
  });
});
