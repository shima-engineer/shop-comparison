// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { HotpepperError, requestHotpepper } from "./client";
import { gourmetResponseSchema } from "./schema";

const API_KEY = "secret-test-key";
const options = { apiKey: API_KEY, cache: "no-store" as const };

function stubFetch(
  implementation: (url: URL, init?: RequestInit) => Promise<Response>,
) {
  const fetchMock = vi.fn(implementation);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const jsonResponse = (body: unknown, status = 200) =>
  Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );

async function expectError(
  promise: Promise<unknown>,
  kind: HotpepperError["kind"],
) {
  const error = await promise.catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(HotpepperError);
  expect(error).toMatchObject({ kind });
  // エラーメッセージにAPIキーを含めない
  expect(String(error)).not.toContain(API_KEY);
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("requestHotpepper", () => {
  it("APIキー・JSON形式・条件をクエリに付けて呼び出し、検証済みの値を返す", async () => {
    const fetchMock = stubFetch(() =>
      jsonResponse({ results: { results_available: "3", shop: [] } }),
    );
    const data = await requestHotpepper(
      "gourmet",
      { middle_area: "Y005,Y006" },
      gourmetResponseSchema,
      options,
    );

    expect(data.results.results_available).toBe(3);
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url?.toString()).toContain("/hotpepper/gourmet/v1/");
    expect(url?.searchParams.get("key")).toBe(API_KEY);
    expect(url?.searchParams.get("format")).toBe("json");
    expect(url?.searchParams.get("middle_area")).toBe("Y005,Y006");
    expect(init?.cache).toBe("no-store");
  });

  it("AC9-1 指定時間内に応答しない場合はタイムアウトとして扱う", async () => {
    stubFetch(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () =>
            reject(init.signal?.reason),
          );
        }),
    );
    await expectError(
      requestHotpepper("gourmet", {}, gourmetResponseSchema, {
        ...options,
        timeoutMs: 20,
      }),
      "timeout",
    );
  });

  it("通信に失敗した場合はAPI障害として扱う", async () => {
    stubFetch(() => Promise.reject(new TypeError("fetch failed")));
    await expectError(
      requestHotpepper("gourmet", {}, gourmetResponseSchema, options),
      "unavailable",
    );
  });

  it("HTTPエラーの場合はAPI障害として扱う", async () => {
    stubFetch(() => jsonResponse({}, 500));
    await expectError(
      requestHotpepper("gourmet", {}, gourmetResponseSchema, options),
      "unavailable",
    );
  });

  it("APIがエラー内容を返した場合はAPI障害として扱う", async () => {
    stubFetch(() =>
      jsonResponse({
        results: { error: [{ code: 2000, message: "認証エラー" }] },
      }),
    );
    await expectError(
      requestHotpepper("gourmet", {}, gourmetResponseSchema, options),
      "unavailable",
    );
  });

  it("JSONとして読めない場合は不正なレスポンスとして扱う", async () => {
    stubFetch(() =>
      Promise.resolve(
        new Response("<html>maintenance</html>", { status: 200 }),
      ),
    );
    await expectError(
      requestHotpepper("gourmet", {}, gourmetResponseSchema, options),
      "invalid_response",
    );
  });

  it("想定と異なる構造の場合は不正なレスポンスとして扱う", async () => {
    stubFetch(() => jsonResponse({ unexpected: true }));
    await expectError(
      requestHotpepper("gourmet", {}, gourmetResponseSchema, options),
      "invalid_response",
    );
  });
});
