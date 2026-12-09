import { describe, expect, it } from "vitest";
import { createPollInputSchema, pollSettingsSchema } from "./schema";

const parseSettings = (expectedParticipants: string, title = "") =>
  pollSettingsSchema.safeParse({ title, expectedParticipants });

describe("pollSettingsSchema（投票ページの設定）", () => {
  it.each(["1", "31", "2.5", "0", "-2", "abc", "２"])(
    "AC4-2 参加予定人数「%s」はエラー",
    (value) => {
      const result = parseSettings(value);
      expect(result.success).toBe(false);
      expect(result.error?.issues[0]?.message).toBe(
        "2〜30人で入力してください",
      );
    },
  );

  it.each([
    ["2", 2],
    ["30", 30],
    [" 6 ", 6],
    ["", null],
  ])("参加予定人数「%s」は %s として受け付ける", (value, expected) => {
    expect(parseSettings(value)).toMatchObject({
      success: true,
      data: { expectedParticipants: expected },
    });
  });

  it.each([
    ["   ", ""],
    [" 12/5 同期ごはん ", "12/5 同期ごはん"],
  ])("タイトル「%s」は前後の空白を除いて「%s」になる", (value, expected) => {
    expect(parseSettings("", value)).toMatchObject({
      success: true,
      data: { title: expected },
    });
  });

  it("タイトルは30文字まで、31文字はエラー", () => {
    expect(parseSettings("", "あ".repeat(30)).success).toBe(true);
    expect(parseSettings("", "あ".repeat(31)).success).toBe(false);
  });
});

describe("createPollInputSchema（作成の入力）", () => {
  const settings = { title: "", expectedParticipants: "" };

  it("候補は2〜5件", () => {
    for (const ids of [
      ["A1", "A2"],
      ["A1", "A2", "A3", "A4", "A5"],
    ]) {
      expect(
        createPollInputSchema.safeParse({ ...settings, shopIds: ids }).success,
      ).toBe(true);
    }
  });

  it.each([
    ["1件", ["A1"]],
    ["6件", ["A1", "A2", "A3", "A4", "A5", "A6"]],
    ["重複", ["A1", "A1"]],
    ["英数字以外", ["A1", "A2,A3"]],
  ])("候補が%sの場合はエラー", (_, shopIds) => {
    expect(
      createPollInputSchema.safeParse({ ...settings, shopIds }).success,
    ).toBe(false);
  });
});
