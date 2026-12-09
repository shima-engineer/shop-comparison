import { describe, expect, it } from "vitest";
import {
  generatePollId,
  generateToken,
  hashIpAddress,
  hashToken,
} from "./tokens";

const BASE64URL = /^[A-Za-z0-9_-]+$/;

describe("トークンの生成・ハッシュ化（tech-stack.md T3）", () => {
  it("投票IDは128bitのランダム値（base64urlで22文字）", () => {
    const id = generatePollId();
    expect(id).toHaveLength(22);
    expect(id).toMatch(BASE64URL);
  });

  it("管理トークンは256bitのランダム値（base64urlで43文字）", () => {
    const token = generateToken();
    expect(token).toHaveLength(43);
    expect(token).toMatch(BASE64URL);
  });

  it("AC4-3 生成するたびに異なる値になる", () => {
    const ids = new Set(Array.from({ length: 100 }, generatePollId));
    const tokens = new Set(Array.from({ length: 100 }, generateToken));
    expect(ids.size).toBe(100);
    expect(tokens.size).toBe(100);
  });

  it("トークンのハッシュはSHA-256の16進64文字で、同じ値からは同じハッシュになる", () => {
    const hash = hashToken("token");
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hashToken("token")).toBe(hash);
    expect(hashToken("tokem")).not.toBe(hash);
  });

  it("IPのハッシュは秘密値によって変わる（秘密値なしに逆算できない）", () => {
    const hash = hashIpAddress("203.0.113.1", "secret-a");
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hashIpAddress("203.0.113.1", "secret-a")).toBe(hash);
    expect(hashIpAddress("203.0.113.1", "secret-b")).not.toBe(hash);
    expect(hash).not.toBe(hashToken("203.0.113.1"));
  });
});
