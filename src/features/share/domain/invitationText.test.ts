import { describe, expect, it } from "vitest";
import {
  buildAdminUrlMemo,
  buildInvitationText,
  type InvitationShop,
} from "./invitationText";

const shop = (
  name: string,
  override: Partial<InvitationShop> = {},
): InvitationShop => ({
  name,
  genre: "居酒屋",
  budget: { kind: "value", text: "3,001〜4,000円" },
  station: "渋谷駅",
  ...override,
});

const POLL_URL = "https://example.com/p/poll-id-0000000000000a";

describe("buildInvitationText（投票依頼文）", () => {
  it("AC5-1 3店の店名と参加者用URLを含む", () => {
    expect(
      buildInvitationText({
        title: "12/5 同期ごはん",
        shops: [
          shop("架空店A"),
          shop("架空店B", { genre: "和食", station: "新宿駅" }),
          shop("架空店C"),
        ],
        pollUrl: POLL_URL,
      }),
    ).toBe(
      [
        "【12/5 同期ごはん】お店の投票をお願いします",
        "候補は3店です。",
        "1. 架空店A（居酒屋／3,001〜4,000円／渋谷駅）",
        "2. 架空店B（和食／3,001〜4,000円／新宿駅）",
        "3. 架空店C（居酒屋／3,001〜4,000円／渋谷駅）",
        "▼投票はこちら（ログイン不要・1分で完了）",
        POLL_URL,
      ].join("\n"),
    );
  });

  it("AC5-2 予算が取れない店舗は括弧内から予算を省き、「未確認」も書かない", () => {
    const text = buildInvitationText({
      title: "お店決めの投票",
      shops: [shop("架空店A", { budget: { kind: "unconfirmed" } })],
      pollUrl: POLL_URL,
    });

    expect(text).toContain("1. 架空店A（居酒屋／渋谷駅）");
    expect(text).not.toContain("未確認");
  });

  it("ジャンル・予算・最寄駅がすべて取れない店舗は括弧ごと省く", () => {
    const text = buildInvitationText({
      title: "お店決めの投票",
      shops: [
        shop("架空店A", {
          genre: null,
          budget: { kind: "unconfirmed" },
          station: null,
        }),
      ],
      pollUrl: POLL_URL,
    });

    expect(text).toContain("\n1. 架空店A\n");
  });
});

describe("buildAdminUrlMemo（幹事用URLを自分に送る本文）", () => {
  it("他の人に送らないよう注記し、タイトルと管理URLを並べる", () => {
    expect(
      buildAdminUrlMemo("12/5 同期ごはん", "https://example.com/admin/token"),
    ).toBe(
      "【幹事用・他の人に送らないでください】12/5 同期ごはん\nhttps://example.com/admin/token",
    );
  });
});
