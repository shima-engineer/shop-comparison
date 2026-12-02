import { describe, expect, it } from "vitest";
import type { Shop } from "@/lib/shop";
import { cardValueText, toShopCardView } from "./toShopCardView";

const baseShop: Shop = {
  id: "TEST000001",
  name: "架空酒場 テスト",
  photoUrl: "https://example.com/photo.jpg",
  genreName: "居酒屋",
  budget: { code: "B003", name: "3001～4000円", average: null },
  stationName: "架空",
  address: "東京都架空区1-1",
  access: "架空駅から徒歩1分",
  capacity: 40,
  nonSmoking: "全面禁煙",
  lunch: "あり",
  course: "あり",
  privateRoom: "あり ：2名～8名の半個室あり",
  freeDrink: "なし",
  open: "11:30～14:00 17:00～23:00",
  close: "日曜日",
  pageUrl: "https://example.com/shop",
};

const view = (override: Partial<Shop> = {}) =>
  toShopCardView({ ...baseShop, ...override });

describe("toShopCardView", () => {
  it("値があれば表示用の文字列に変換する", () => {
    expect(view()).toMatchObject({
      budget: { kind: "value", text: "3,001〜4,000円" },
      station: "架空駅",
      nonSmoking: { kind: "value", text: "全面禁煙" },
      lunch: { kind: "value", text: "○" },
      night: { kind: "value", text: "○（目安）" },
      openingHours: { kind: "value", text: "11:30～14:00 17:00～23:00" },
      holidays: { kind: "value", text: "日曜日" },
    });
  });

  it("AC2-1 禁煙の値が空なら未確認", () => {
    expect(view({ nonSmoking: null }).nonSmoking).toEqual({
      kind: "unconfirmed",
    });
  });

  it("禁煙の値はそのまま表示する（一部禁煙を○✕にまとめない）", () => {
    expect(view({ nonSmoking: "一部禁煙" }).nonSmoking).toEqual({
      kind: "value",
      text: "一部禁煙",
    });
  });

  it("AC2-2 コースありは「コースのみかは未確認」を添える", () => {
    expect(view().course).toEqual({
      kind: "value",
      text: "コースあり（コースのみかは未確認）",
    });
    expect(view({ course: "なし" }).course).toEqual({
      kind: "value",
      text: "コースなし",
    });
    expect(view({ course: null }).course).toEqual({ kind: "unconfirmed" });
  });

  it("夜営業は独自判定のため「（目安）」を付け、昼営業には付けない", () => {
    expect(view({ open: "11:00～15:00", lunch: "なし" })).toMatchObject({
      night: { kind: "value", text: "✕（目安）" },
      lunch: { kind: "value", text: "✕" },
    });
    expect(view({ open: "要問合せ", lunch: null })).toMatchObject({
      night: { kind: "unconfirmed" },
      lunch: { kind: "unconfirmed" },
    });
  });

  it("個室・飲み放題は先頭の「あり／なし」だけを使い、宣伝文は表示しない", () => {
    expect(view()).toMatchObject({
      privateRoom: { kind: "value", text: "あり" },
      freeDrink: { kind: "value", text: "なし" },
    });
    expect(view({ privateRoom: "要相談" }).privateRoom).toEqual({
      kind: "unconfirmed",
    });
  });

  it("判断に関わる項目は値がなくても未確認として残る", () => {
    const empty = view({ budget: null, open: null, close: null });
    expect(empty).toMatchObject({
      budget: { kind: "unconfirmed" },
      night: { kind: "unconfirmed" },
      openingHours: { kind: "unconfirmed" },
      holidays: { kind: "unconfirmed" },
    });
  });

  it("補足的な項目は値がなければ null（表示しない）", () => {
    expect(
      view({ genreName: null, stationName: null, access: null }),
    ).toMatchObject({
      genre: null,
      station: null,
      access: null,
    });
  });

  it("駅名がすでに「駅」で終わる場合は付け足さない", () => {
    expect(view({ stationName: "架空駅" }).station).toBe("架空駅");
  });

  it("予算の桁区切りは4桁以上の数値だけに付ける", () => {
    expect(
      view({ budget: { code: null, name: "501～1000円", average: null } })
        .budget,
    ).toEqual({
      kind: "value",
      text: "501〜1,000円",
    });
  });

  it("Googleマップの検索URLを含める", () => {
    expect(view().googleMapsUrl).toContain(
      "https://www.google.com/maps/search/?api=1&query=",
    );
  });
});

describe("cardValueText", () => {
  it("値はそのまま、未確認は「未確認」の文字列にする", () => {
    expect(cardValueText({ kind: "value", text: "全面禁煙" })).toBe("全面禁煙");
    expect(cardValueText({ kind: "unconfirmed" })).toBe("未確認");
  });
});
