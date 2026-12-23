import { describe, expect, it } from "vitest";
import { isValidCronAuthorization } from "./cronSecret";

const SECRET = "s".repeat(32);

describe("isValidCronAuthorization（CRON_SECRET の照合）", () => {
  it("Bearer と一致する秘密値なら許可する", () => {
    expect(isValidCronAuthorization(`Bearer ${SECRET}`, SECRET)).toBe(true);
  });

  it("ヘッダーがない・秘密値が違う・Bearer がない・長さが違う場合は拒否する", () => {
    expect(isValidCronAuthorization(null, SECRET)).toBe(false);
    expect(isValidCronAuthorization(`Bearer ${"x".repeat(32)}`, SECRET)).toBe(
      false,
    );
    expect(isValidCronAuthorization(SECRET, SECRET)).toBe(false);
    expect(isValidCronAuthorization(`Bearer ${SECRET}x`, SECRET)).toBe(false);
    expect(isValidCronAuthorization("", SECRET)).toBe(false);
  });
});
