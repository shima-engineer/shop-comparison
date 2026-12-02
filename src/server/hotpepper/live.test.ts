// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { getMastersLive, getShopsByIdsLive, searchShopsLive } from "./live";

function stubFetchWith(bodyFor: (url: URL) => unknown) {
  const fetchMock = vi.fn((url: URL) =>
    Promise.resolve(new Response(JSON.stringify(bodyFor(url)))),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const shop = (id: string) => ({ id, name: `架空の店 ${id}` });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("searchShopsLive", () => {
  it("複数エリア・条件を指定し、100件・おすすめ順で検索する", async () => {
    const fetchMock = stubFetchWith(() => ({
      results: { results_available: "128", shop: [shop("T1")] },
    }));
    const result = await searchShopsLive(
      {
        areaCodes: ["Y005", "Y006"],
        keyword: "駅",
        nonSmoking: true,
        course: true,
      },
      "key",
    );

    const url = fetchMock.mock.calls[0]?.[0];
    expect(Object.fromEntries(url?.searchParams ?? [])).toMatchObject({
      middle_area: "Y005,Y006",
      count: "100",
      order: "4",
      keyword: "駅",
      non_smoking: "1",
      course: "1",
    });
    expect(url?.searchParams.has("lunch")).toBe(false);
    expect(result).toMatchObject({ total: 128, shops: [{ id: "T1" }] });
  });

  it("エリアが0個または6個以上の場合は呼び出さない", async () => {
    const fetchMock = stubFetchWith(() => ({ results: {} }));
    await expect(searchShopsLive({ areaCodes: [] }, "key")).rejects.toThrow();
    await expect(
      searchShopsLive({ areaCodes: ["1", "2", "3", "4", "5", "6"] }, "key"),
    ).rejects.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("getShopsByIdsLive", () => {
  it("1回の呼び出しで取得し、指定した順番に並べ、返らない店舗は除く", async () => {
    const fetchMock = stubFetchWith(() => ({
      results: { shop: [shop("C"), shop("A")] },
    }));
    const shops = await getShopsByIdsLive(["A", "B", "C"], "key");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0].searchParams.get("id")).toBe("A,B,C");
    expect(shops.map((s) => s.id)).toEqual(["A", "C"]);
  });

  it("IDが空なら呼び出さずに空の配列を返す", async () => {
    const fetchMock = stubFetchWith(() => ({ results: {} }));
    await expect(getShopsByIdsLive([], "key")).resolves.toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("getMastersLive", () => {
  it("東京の中エリア・ジャンル・予算を取得する", async () => {
    const fetchMock = stubFetchWith((url) => {
      if (url.pathname.includes("middle_area"))
        return {
          results: { middle_area: [{ code: "Y030", name: "渋谷", extra: 1 }] },
        };
      if (url.pathname.includes("genre"))
        return { results: { genre: [{ code: "G001", name: "居酒屋" }] } };
      return { results: { budget: [{ code: "B003", name: "3001～4000円" }] } };
    });
    const masters = await getMastersLive("key");

    const areaUrl = fetchMock.mock.calls
      .map(([url]) => url)
      .find((url) => url.pathname.includes("middle_area"));
    expect(areaUrl?.searchParams.get("large_area")).toBe("Z011");
    expect(masters).toEqual({
      areas: [{ code: "Y030", name: "渋谷" }],
      genres: [{ code: "G001", name: "居酒屋" }],
      budgets: [{ code: "B003", name: "3001～4000円" }],
    });
  });
});
