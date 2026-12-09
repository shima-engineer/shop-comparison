import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Shop } from "@/lib/shop";
import { HotpepperError } from "@/server/hotpepper/client";
import { searchShops } from "./actions";

const hotpepperSearch = vi.hoisted(() => vi.fn());

vi.mock("@/server/hotpepper", async () => ({
  HotpepperError: (await import("@/server/hotpepper/client")).HotpepperError,
  searchShops: hotpepperSearch,
}));

const shop: Shop = {
  id: "J001",
  name: "架空酒場",
  photoUrl: null,
  genreName: "居酒屋",
  budget: { code: "B1", name: "3001～4000円", average: null },
  stationName: "渋谷",
  address: null,
  access: null,
  capacity: 30,
  nonSmoking: null,
  lunch: null,
  course: null,
  privateRoom: null,
  freeDrink: null,
  open: null,
  close: null,
  pageUrl: null,
};

describe("searchShops（検索の Server Action）", () => {
  beforeEach(() => {
    hotpepperSearch.mockReset();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("AC1-2 指定した条件をそのまま検索に渡し、画面用の店舗データを返す", async () => {
    hotpepperSearch.mockResolvedValue({ total: 120, shops: [shop] });

    const result = await searchShops({
      areaCodes: ["A1", "A2"],
      nonSmoking: true,
      course: true,
    });

    expect(hotpepperSearch).toHaveBeenCalledWith({
      areaCodes: ["A1", "A2"],
      nonSmoking: true,
      course: true,
    });
    expect(result).toEqual({
      ok: true,
      data: {
        total: 120,
        shops: [
          expect.objectContaining({
            card: expect.objectContaining({ id: "J001", name: "架空酒場" }),
            budgetMin: 3001,
            capacity: 30,
          }),
        ],
      },
    });
  });

  it("キーワードは前後の空白を除き、空白のみなら指定しない", async () => {
    hotpepperSearch.mockResolvedValue({ total: 0, shops: [] });

    await searchShops({ areaCodes: ["A1"], keyword: " 焼鳥 " });
    await searchShops({ areaCodes: ["A1"], keyword: "   " });

    expect(hotpepperSearch).toHaveBeenNthCalledWith(1, {
      areaCodes: ["A1"],
      keyword: "焼鳥",
    });
    expect(hotpepperSearch).toHaveBeenNthCalledWith(2, { areaCodes: ["A1"] });
  });

  it.each([
    ["エリア未選択", { areaCodes: [] }],
    ["エリア6つ", { areaCodes: ["1", "2", "3", "4", "5", "6"] }],
    ["キーワード51文字", { areaCodes: ["A1"], keyword: "あ".repeat(51) }],
    ["条件の形が不正", "areaCodes=A1"],
  ])("%sの場合は VALIDATION を返し、APIを呼ばない", async (_, input) => {
    const result = await searchShops(input);

    expect(result).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
    expect(hotpepperSearch).not.toHaveBeenCalled();
  });

  it("エリア5つ・キーワード50文字は検索できる", async () => {
    hotpepperSearch.mockResolvedValue({ total: 0, shops: [] });

    const result = await searchShops({
      areaCodes: ["1", "2", "3", "4", "5"],
      keyword: "あ".repeat(50),
    });

    expect(result.ok).toBe(true);
  });

  it("AC1-5 APIの失敗は EXTERNAL_API と「お店の情報を取得できませんでした」を返す", async () => {
    hotpepperSearch.mockRejectedValue(
      new HotpepperError("timeout", "応答しませんでした"),
    );

    expect(await searchShops({ areaCodes: ["A1"] })).toEqual({
      ok: false,
      error: {
        code: "EXTERNAL_API",
        message: "お店の情報を取得できませんでした",
      },
    });
  });

  it("想定外の例外は UNEXPECTED と汎用メッセージを返し、詳細を返さない", async () => {
    hotpepperSearch.mockRejectedValue(new Error("内部の詳細"));

    expect(await searchShops({ areaCodes: ["A1"] })).toEqual({
      ok: false,
      error: {
        code: "UNEXPECTED",
        message: "問題が発生しました。時間をおいて再度お試しください",
      },
    });
  });
});
