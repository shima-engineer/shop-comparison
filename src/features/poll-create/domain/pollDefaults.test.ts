import { describe, expect, it } from "vitest";
import { pollExpiresAt, resolvePollTitle } from "./pollDefaults";

describe("resolvePollTitle（タイトルの既定値）", () => {
  it("AC4-1 未入力・空白のみのときは「お店決めの投票」", () => {
    expect(resolvePollTitle("")).toBe("お店決めの投票");
    expect(resolvePollTitle("   ")).toBe("お店決めの投票");
  });

  it("入力があれば前後の空白を除いて使う", () => {
    expect(resolvePollTitle(" 12/5 同期ごはん ")).toBe("12/5 同期ごはん");
  });
});

describe("pollExpiresAt（有効期限）", () => {
  it("作成から90日後", () => {
    const createdAt = new Date("2026-12-09T00:00:00Z");
    expect(pollExpiresAt(createdAt).toISOString()).toBe(
      "2027-03-09T00:00:00.000Z",
    );
  });
});
