import { describe, expect, it } from "vitest";
import { buildDecisionText, type DecisionShop } from "./decisionText";

const PAGE_URL = "https://www.hotpepper.jp/strJ000000001/";

const shop = (override: Partial<DecisionShop> = {}): DecisionShop => ({
  name: "架空店A",
  genre: "居酒屋",
  budget: { kind: "value", text: "3,001〜4,000円" },
  station: "渋谷駅",
  pageUrl: PAGE_URL,
  ...override,
});

describe("buildDecisionText（決定告知文）", () => {
  it("AC5-6 決定店の店名とホットペッパーの店舗URLを含む", () => {
    expect(buildDecisionText("12/5 同期ごはん", shop())).toBe(
      [
        "【12/5 同期ごはん】お店が決まりました",
        "架空店A",
        "居酒屋／3,001〜4,000円／渋谷駅",
        "▼お店の情報",
        PAGE_URL,
      ].join("\n"),
    );
  });

  it("AC5-2 予算が取れない場合は省き、「未確認」の文字も入らない", () => {
    const text = buildDecisionText(
      "12/5 同期ごはん",
      shop({ budget: { kind: "unconfirmed" } }),
    );

    expect(text).toContain("居酒屋／渋谷駅");
    expect(text).not.toContain("未確認");
  });

  it("店舗URLが取れない場合は「▼お店の情報」とURLの行を省く", () => {
    expect(buildDecisionText("12/5 同期ごはん", shop({ pageUrl: null }))).toBe(
      [
        "【12/5 同期ごはん】お店が決まりました",
        "架空店A",
        "居酒屋／3,001〜4,000円／渋谷駅",
      ].join("\n"),
    );
  });
});
