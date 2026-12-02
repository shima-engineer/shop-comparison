// @vitest-environment node
import { describe, expect, it } from "vitest";
import { getMastersMock, getShopsByIdsMock, searchShopsMock } from "./mock";

describe("searchShopsMock", () => {
  it("指定したエリアのいずれかに該当する店舗だけを返す", async () => {
    const shibuya = await searchShopsMock({ areaCodes: ["MA01"] });
    const shibuyaOrShinjuku = await searchShopsMock({
      areaCodes: ["MA01", "MA02"],
    });
    expect(shibuya.total).toBeGreaterThan(0);
    expect(shibuyaOrShinjuku.total).toBeGreaterThan(shibuya.total);
  });

  it("禁煙席ありの条件は全面禁煙と一部禁煙を含む", async () => {
    const { shops } = await searchShopsMock({
      areaCodes: ["MA01", "MA02", "MA03", "MA04", "MA05"],
      nonSmoking: true,
    });
    const values = new Set(shops.map((shop) => shop.nonSmoking));
    expect(values).toEqual(new Set(["全面禁煙", "一部禁煙"]));
  });

  it("条件を重ねるとすべてを満たす店舗だけになる", async () => {
    const { shops } = await searchShopsMock({
      areaCodes: ["MA01"],
      lunch: true,
      course: true,
    });
    expect(shops.length).toBeGreaterThan(0);
    expect(
      shops.every((shop) => shop.lunch === "あり" && shop.course === "あり"),
    ).toBe(true);
  });

  it("キーワードは店名に含まれるもので絞り込む", async () => {
    const { shops } = await searchShopsMock({
      areaCodes: ["MA01"],
      keyword: "炭火",
    });
    expect(shops.map((shop) => shop.name)).toEqual(["炭火焼 たけ"]);
  });

  it("該当がなければ0件", async () => {
    await expect(
      searchShopsMock({ areaCodes: ["MA01"], keyword: "存在しない" }),
    ).resolves.toEqual({ total: 0, shops: [] });
  });
});

describe("getShopsByIdsMock", () => {
  it("指定した順番で返し、存在しないIDは除く", async () => {
    const shops = await getShopsByIdsMock(["MOCK000002", "NOPE", "MOCK000001"]);
    expect(shops.map((shop) => shop.id)).toEqual(["MOCK000002", "MOCK000001"]);
  });
});

describe("getMastersMock", () => {
  it("エリア・ジャンル・予算の一覧を返す", async () => {
    const masters = await getMastersMock();
    expect(masters.areas.length).toBeGreaterThan(0);
    expect(masters.genres.length).toBeGreaterThan(0);
    expect(masters.budgets.length).toBeGreaterThan(0);
  });
});
