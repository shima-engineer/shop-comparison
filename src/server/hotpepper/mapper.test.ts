// @vitest-environment node
import { describe, expect, it } from "vitest";
import { toShop } from "./mapper";
import { rawShopSchema } from "./schema";

// 架空の店舗のレスポンス（形式は技術検証で確認した実APIに合わせる）
const rawShop = {
  id: "TEST000001",
  name: "架空酒場 テスト",
  photo: {
    mobile: { l: "https://example.com/m.jpg" },
    pc: { l: "https://example.com/pc.jpg" },
  },
  genre: { name: "居酒屋" },
  budget: { code: "B003", name: "3001～4000円", average: "3500円" },
  station_name: "架空",
  address: "東京都架空区1-1",
  access: "架空駅から徒歩1分",
  capacity: "54",
  non_smoking: "全面禁煙",
  lunch: "あり",
  course: "あり",
  private_room: "あり ：最大10名",
  free_drink: "なし",
  open: "月～日: 17:00～23:00",
  close: "なし",
  urls: { pc: "https://example.com/shop" },
};

const parse = (raw: unknown) => toShop(rawShopSchema.parse(raw));

describe("toShop", () => {
  it("アプリ内の店舗型に変換し、文字列の席数を数値にする", () => {
    expect(parse(rawShop)).toEqual({
      id: "TEST000001",
      name: "架空酒場 テスト",
      photoUrl: "https://example.com/m.jpg",
      genreName: "居酒屋",
      budget: { code: "B003", name: "3001～4000円", average: "3500円" },
      stationName: "架空",
      address: "東京都架空区1-1",
      access: "架空駅から徒歩1分",
      capacity: 54,
      nonSmoking: "全面禁煙",
      lunch: "あり",
      course: "あり",
      privateRoom: "あり ：最大10名",
      freeDrink: "なし",
      open: "月～日: 17:00～23:00",
      close: "なし",
      pageUrl: "https://example.com/shop",
    });
  });

  it("空文字・空白のみの項目は null にする", () => {
    const shop = parse({
      ...rawShop,
      non_smoking: "",
      open: "  ",
      capacity: "",
    });
    expect(shop).toMatchObject({
      nonSmoking: null,
      open: null,
      capacity: null,
    });
  });

  it("項目そのものがなくても変換でき、値は null になる", () => {
    const shop = parse({ id: "TEST000002", name: "最小の店" });
    expect(shop).toMatchObject({
      photoUrl: null,
      budget: null,
      genreName: null,
      pageUrl: null,
      lunch: null,
    });
  });

  it("スマホ向けの写真がなければPC向けの写真を使う", () => {
    expect(
      parse({ ...rawShop, photo: { pc: { l: "https://example.com/pc.jpg" } } })
        .photoUrl,
    ).toBe("https://example.com/pc.jpg");
  });

  it("予算の項目がすべて空なら予算は null", () => {
    expect(
      parse({ ...rawShop, budget: { code: "", name: "", average: "" } }).budget,
    ).toBeNull();
  });

  it("店名がない店舗は検証で拒否する", () => {
    expect(() => rawShopSchema.parse({ id: "TEST000003", name: "" })).toThrow();
  });
});
