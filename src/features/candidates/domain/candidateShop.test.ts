import { describe, expect, it } from "vitest";
import type { Shop } from "@/lib/shop";
import { toCandidateShops } from "./candidateShop";

function shop(id: string): Shop {
  return {
    id,
    name: `架空店${id}`,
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
}

describe("toCandidateShops（候補一覧の店舗）", () => {
  it("選んだ順に並べる（APIの返却順に依存しない）", () => {
    const result = toCandidateShops(["B", "A"], [shop("A"), shop("B")]);
    expect(result.map((candidate) => candidate.shopId)).toEqual(["B", "A"]);
    expect(result[0]).toMatchObject({
      status: "available",
      card: { name: "架空店B" },
    });
  });

  it("取得できなかった店舗は「取得できない」として一覧に残す", () => {
    expect(toCandidateShops(["A", "X"], [shop("A")])).toEqual([
      expect.objectContaining({ shopId: "A", status: "available" }),
      { shopId: "X", status: "unavailable" },
    ]);
  });
});
