import { describe, expect, it } from "vitest";
import { voteFormSchema } from "./schema";

const valid = { timeBand: "EITHER", shopId: "MOCK000001", nickname: "たろう" };

const firstMessage = (input: Record<string, unknown>) =>
  voteFormSchema.safeParse(input).error?.issues[0]?.message;

describe("voteFormSchema（投票の入力）", () => {
  it("時間帯・お店・ニックネームがそろえば受け付け、ニックネームの前後の空白を除く", () => {
    expect(voteFormSchema.parse({ ...valid, nickname: " たろう " })).toEqual(
      valid,
    );
  });

  it("AC6-1 未選択・未入力はそれぞれのエラー", () => {
    expect(firstMessage({ ...valid, timeBand: undefined })).toBe(
      "時間帯を選んでください",
    );
    expect(firstMessage({ ...valid, shopId: null })).toBe(
      "お店を1つ選んでください",
    );
    expect(firstMessage({ ...valid, nickname: "   " })).toBe(
      "ニックネームを入力してください",
    );
  });

  it("ニックネームは10文字まで（絵文字も1文字）、11文字はエラー", () => {
    expect(
      voteFormSchema.safeParse({ ...valid, nickname: "あ".repeat(10) }).success,
    ).toBe(true);
    expect(
      voteFormSchema.safeParse({ ...valid, nickname: "🍣".repeat(10) }).success,
    ).toBe(true);
    expect(firstMessage({ ...valid, nickname: "あ".repeat(11) })).toBe(
      "10文字以内で入力してください",
    );
  });

  it("時間帯・店舗IDが不正な値はエラー", () => {
    expect(
      voteFormSchema.safeParse({ ...valid, timeBand: "NIGHT" }).success,
    ).toBe(false);
    expect(voteFormSchema.safeParse({ ...valid, shopId: "../x" }).success).toBe(
      false,
    );
  });
});
