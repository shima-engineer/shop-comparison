import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Shop } from "@/lib/shop";
import { HotpepperError } from "@/server/hotpepper/client";
import { getCandidateShops } from "./actions";

const getShopsByIds = vi.hoisted(() => vi.fn());

vi.mock("@/server/hotpepper", async () => ({
  HotpepperError: (await import("@/server/hotpepper/client")).HotpepperError,
  getShopsByIds,
}));

const shop: Shop = {
  id: "J001",
  name: "架空酒場",
  photoUrl: null,
  genreName: null,
  budget: null,
  stationName: null,
  address: null,
  access: null,
  capacity: null,
  nonSmoking: null,
  lunch: null,
  course: null,
  privateRoom: null,
  freeDrink: null,
  open: null,
  close: null,
  pageUrl: null,
};

describe("getCandidateShops（候補店舗の取得）", () => {
  beforeEach(() => {
    getShopsByIds.mockReset();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("店舗IDから店舗情報を取得し、取得できない店舗も選んだ順に返す", async () => {
    getShopsByIds.mockResolvedValue([shop]);

    const result = await getCandidateShops(["J999", "J001"]);

    expect(getShopsByIds).toHaveBeenCalledWith(["J999", "J001"]);
    expect(result).toEqual({
      ok: true,
      data: [
        { shopId: "J999", status: "unavailable" },
        expect.objectContaining({
          shopId: "J001",
          status: "available",
          card: expect.objectContaining({ name: "架空酒場" }),
        }),
      ],
    });
  });

  it("5店まで取得できる", async () => {
    getShopsByIds.mockResolvedValue([]);
    const result = await getCandidateShops(["A1", "A2", "A3", "A4", "A5"]);
    expect(result.ok).toBe(true);
  });

  it.each([
    ["0店", []],
    ["6店", ["A1", "A2", "A3", "A4", "A5", "A6"]],
    ["重複", ["A1", "A1"]],
    ["英数字以外を含むID", ["A1,A2"]],
    ["配列でない", "A1"],
  ])("%sの場合は VALIDATION を返し、APIを呼ばない", async (_, input) => {
    const result = await getCandidateShops(input);
    expect(result).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
    expect(getShopsByIds).not.toHaveBeenCalled();
  });

  it("APIの失敗は EXTERNAL_API と「お店の情報を取得できませんでした」を返す", async () => {
    getShopsByIds.mockRejectedValue(
      new HotpepperError("unavailable", "API側の障害"),
    );
    expect(await getCandidateShops(["J001"])).toEqual({
      ok: false,
      error: {
        code: "EXTERNAL_API",
        message: "お店の情報を取得できませんでした",
      },
    });
  });

  it("想定外の例外は UNEXPECTED と汎用メッセージを返す", async () => {
    getShopsByIds.mockRejectedValue(new Error("内部の詳細"));
    expect(await getCandidateShops(["J001"])).toMatchObject({
      ok: false,
      error: { code: "UNEXPECTED" },
    });
  });
});
