import { describe, expect, it } from "vitest";
import { buildGoogleMapsSearchUrl } from "./googleMapsUrl";

describe("buildGoogleMapsSearchUrl", () => {
  it("AC2-8 店名と住所をURLエンコードした検索URLを作る", () => {
    const url = new URL(
      buildGoogleMapsSearchUrl("炭火焼 たけ", "東京都架空区1-2-3"),
    );
    expect(url.origin + url.pathname).toBe(
      "https://www.google.com/maps/search/",
    );
    expect(url.searchParams.get("api")).toBe("1");
    expect(url.searchParams.get("query")).toBe("炭火焼 たけ 東京都架空区1-2-3");
    expect(buildGoogleMapsSearchUrl("A&B", null)).toContain("query=A%26B");
  });

  it("住所がなければ店名だけで検索する", () => {
    expect(
      new URL(buildGoogleMapsSearchUrl("和食 さくら", null)).searchParams.get(
        "query",
      ),
    ).toBe("和食 さくら");
  });
});
