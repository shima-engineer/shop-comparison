import type { z } from "zod";

const BASE_URL = "https://webservice.recruit.co.jp/hotpepper";
const DEFAULT_TIMEOUT_MS = 10_000;

export type HotpepperErrorKind = "timeout" | "unavailable" | "invalid_response";

// 画面での文言の出し分け（SP9）に使うため、失敗を3種類に分類する。メッセージにURL（APIキーを含む）を入れない。
export class HotpepperError extends Error {
  constructor(
    readonly kind: HotpepperErrorKind,
    message: string,
  ) {
    super(message);
    this.name = "HotpepperError";
  }
}

export type HotpepperPath = "gourmet" | "middle_area" | "genre" | "budget";

export type RequestOptions = {
  apiKey: string;
  // 店舗情報は規約の更新義務に従いキャッシュしない。マスタは呼び出し側（use cache）で期限を管理する。
  cache?: RequestCache;
  timeoutMs?: number;
};

type ResponseWithApiError = {
  results: { error?: { code: number | string; message: string }[] };
};

export async function requestHotpepper<T extends ResponseWithApiError>(
  path: HotpepperPath,
  params: Record<string, string>,
  schema: z.ZodType<T>,
  options: RequestOptions,
): Promise<T> {
  const url = new URL(`${BASE_URL}/${path}/v1/`);
  for (const [name, value] of Object.entries({
    ...params,
    key: options.apiKey,
    format: "json",
  })) {
    url.searchParams.set(name, value);
  }

  let response: Response;
  try {
    response = await fetch(url, {
      cache: options.cache,
      signal: AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      throw new HotpepperError(
        "timeout",
        `ホットペッパーAPI（${path}）が応答しませんでした`,
      );
    }
    throw new HotpepperError(
      "unavailable",
      `ホットペッパーAPI（${path}）に接続できませんでした`,
    );
  }

  if (!response.ok) {
    throw new HotpepperError(
      "unavailable",
      `ホットペッパーAPI（${path}）がHTTP ${response.status}を返しました`,
    );
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new HotpepperError(
      "invalid_response",
      `ホットペッパーAPI（${path}）の応答がJSONではありません`,
    );
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new HotpepperError(
      "invalid_response",
      `ホットペッパーAPI（${path}）の応答の形式が想定と異なります`,
    );
  }

  const apiError = parsed.data.results.error?.[0];
  if (apiError) {
    throw new HotpepperError(
      "unavailable",
      `ホットペッパーAPI（${path}）がエラーを返しました（コード: ${apiError.code}）`,
    );
  }

  return parsed.data;
}
