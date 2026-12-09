import { describe, expect, it } from "vitest";
import { lineShareUrl } from "./lineShareUrl";

describe("lineShareUrl（LINEで送る）", () => {
  it("AC5-4 本文をUTF-8でパーセントエンコードする", () => {
    expect(lineShareUrl("【投票】\nhttps://example.com/p/a?b=1&c=2")).toBe(
      "https://line.me/R/share?text=%E3%80%90%E6%8A%95%E7%A5%A8%E3%80%91%0Ahttps%3A%2F%2Fexample.com%2Fp%2Fa%3Fb%3D1%26c%3D2",
    );
  });
});
