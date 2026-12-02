import { describe, expect, it } from "vitest";
import { parseServerEnv } from "./env";

const validEnv = {
  DATABASE_URL: "postgresql://user:pass@localhost:5432/app",
  HOTPEPPER_MODE: "live",
  HOTPEPPER_API_KEY: "dummy-key",
  CRON_SECRET: "c".repeat(32),
  IP_HASH_SECRET: "i".repeat(32),
  APP_BASE_URL: "http://localhost:3000",
};

function omit(key: keyof typeof validEnv): Record<string, string> {
  return Object.fromEntries(
    Object.entries(validEnv).filter(([name]) => name !== key),
  );
}

describe("parseServerEnv", () => {
  it("すべて正しく設定されていれば検証済みの値を返す", () => {
    expect(parseServerEnv(validEnv)).toMatchObject({ HOTPEPPER_MODE: "live" });
  });

  it("HOTPEPPER_MODE を省略すると live になる", () => {
    expect(parseServerEnv(omit("HOTPEPPER_MODE")).HOTPEPPER_MODE).toBe("live");
  });

  it("mock モードでは APIキーがなくてもよい", () => {
    const env = { ...omit("HOTPEPPER_API_KEY"), HOTPEPPER_MODE: "mock" };
    expect(parseServerEnv(env).HOTPEPPER_API_KEY).toBeUndefined();
  });

  it("live モードで APIキーがないとエラーになる", () => {
    expect(() => parseServerEnv(omit("HOTPEPPER_API_KEY"))).toThrow(
      "HOTPEPPER_API_KEY",
    );
  });

  it("秘密値が32文字未満だとエラーになる（境界値）", () => {
    expect(() =>
      parseServerEnv({ ...validEnv, CRON_SECRET: "c".repeat(31) }),
    ).toThrow("CRON_SECRET");
    expect(
      parseServerEnv({ ...validEnv, CRON_SECRET: "c".repeat(32) }).CRON_SECRET,
    ).toHaveLength(32);
  });

  it("エラーメッセージに値そのものを含めない", () => {
    const secretUrl = "not-a-url-but-secret";
    expect(() =>
      parseServerEnv({ ...validEnv, DATABASE_URL: secretUrl }),
    ).toThrow(/^(?!.*not-a-url-but-secret).*DATABASE_URL/);
  });
});
