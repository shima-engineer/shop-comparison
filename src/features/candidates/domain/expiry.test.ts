import { describe, expect, it } from "vitest";
import { CANDIDATES_TTL_MS, isCandidatesExpired } from "./expiry";

describe("isCandidatesExpired（候補の保存期限）", () => {
  const updatedAt = Date.UTC(2026, 11, 9, 0, 0, 0);

  it("最終操作から24時間未満は有効", () => {
    expect(
      isCandidatesExpired(updatedAt, updatedAt + CANDIDATES_TTL_MS - 1),
    ).toBe(false);
  });

  it("最終操作から24時間で期限切れ", () => {
    expect(isCandidatesExpired(updatedAt, updatedAt + CANDIDATES_TTL_MS)).toBe(
      true,
    );
  });
});
