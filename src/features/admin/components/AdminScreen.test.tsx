import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { toShopCardView } from "@/features/shop/domain/toShopCardView";
import type { Shop } from "@/lib/shop";
import type { AdminPoll, ShopTally } from "../queries";
import { AdminScreen } from "./AdminScreen";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("../actions", () => ({
  closePoll: vi.fn(),
  reopenPoll: vi.fn(),
  decidePoll: vi.fn(),
}));

const ADMIN_TOKEN = "a".repeat(43);

function card(shopId: string, pageUrl: string | null = null) {
  const shop: Shop = {
    id: shopId,
    name: `架空店${shopId}`,
    photoUrl: null,
    genreName: null,
    budget: null,
    stationName: null,
    address: null,
    access: null,
    capacity: null,
    nonSmoking: null,
    lunch: null,
    course: null,
    privateRoom: null,
    freeDrink: null,
    open: null,
    close: null,
    pageUrl,
  };
  return toShopCardView(shop);
}

function tally(override: Partial<ShopTally> & { shopId: string }): ShopTally {
  return {
    position: 1,
    votes: 0,
    isTied: false,
    card: card(override.shopId),
    risks: [],
    ...override,
  };
}

function poll(override: Partial<AdminPoll> = {}): AdminPoll {
  return {
    pollId: "poll-id-0000000000000a",
    pollUrl: "https://example.com/p/poll-id-0000000000000a",
    title: "12/5 同期ごはん",
    state: "open",
    answerCount: 5,
    expectedParticipants: 6,
    decidedShopId: null,
    shops: [
      { shopId: "A", status: "available", card: card("A") },
      { shopId: "B", status: "available", card: card("B") },
    ],
    shopTallies: [
      tally({ shopId: "B", position: 2, votes: 3 }),
      tally({ shopId: "A", position: 1, votes: 2 }),
    ],
    timeBandCounts: {
      LUNCH_ONLY: 1,
      PREFER_LUNCH: 1,
      EITHER: 2,
      PREFER_DINNER: 0,
      DINNER_ONLY: 1,
    },
    hasLunchOnlyAndDinnerOnly: false,
    respondentNames: ["けん", "たろう", "はなこ", "みさき", "ゆう"],
    updatedTime: "20:15",
    ...override,
  };
}

const shopSection = () =>
  screen.getByRole("region", { name: "お店ごとの集計（票数順）" });

describe("AdminScreen（SC-04 管理）", () => {
  it("幹事用ページの帯・概要・最終更新時刻と「更新」を表示する", () => {
    render(<AdminScreen adminToken={ADMIN_TOKEN} poll={poll()} />);

    expect(screen.getByRole("note")).toHaveTextContent(
      "幹事用ページ（他の人に送らないでください）",
    );
    expect(
      screen.getByRole("heading", { name: "12/5 同期ごはん" }),
    ).toBeInTheDocument();
    expect(screen.getByText("受付中")).toBeInTheDocument();
    expect(screen.getByText("回答 5/6人")).toBeInTheDocument();
    expect(screen.getByText("20:15 更新")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "更新" })).toBeInTheDocument();
  });

  it("お店ごとの集計を票数順に、票数とともに表示する", () => {
    render(<AdminScreen adminToken={ADMIN_TOKEN} poll={poll()} />);

    const cards = within(shopSection()).getAllByRole("article");
    expect(cards.map((article) => article.getAttribute("aria-label"))).toEqual([
      "架空店B",
      "架空店A",
    ]);
    expect(within(cards[0] ?? document.body).getByText("3票")).toBeVisible();
    expect(screen.queryByText("同票")).not.toBeInTheDocument();
  });

  it("AC7-1 同数の店に「同票」を表示する", () => {
    render(
      <AdminScreen
        adminToken={ADMIN_TOKEN}
        poll={poll({
          shopTallies: [
            tally({ shopId: "A", position: 1, votes: 3, isTied: true }),
            tally({ shopId: "B", position: 2, votes: 3, isTied: true }),
          ],
        })}
      />,
    );

    expect(within(shopSection()).getAllByText("同票")).toHaveLength(2);
  });

  it("AC7-2 参加できない可能性を店ごとに表示し、目安である旨を注記する", () => {
    render(
      <AdminScreen
        adminToken={ADMIN_TOKEN}
        poll={poll({
          shopTallies: [
            tally({
              shopId: "A",
              votes: 2,
              risks: ["昼しか行けない2人が参加できない可能性"],
            }),
          ],
        })}
      />,
    );

    const article = within(shopSection()).getByRole("article", {
      name: "架空店A",
    });
    expect(
      within(article).getByText("昼しか行けない2人が参加できない可能性"),
    ).toBeInTheDocument();
    expect(screen.getByText("※営業時間からの判定は目安です")).toBeVisible();
  });

  it("AC7-4 昼しか行けない人と夜しか行けない人が両方いると、上部に注意を表示する", () => {
    render(
      <AdminScreen
        adminToken={ADMIN_TOKEN}
        poll={poll({ hasLunchOnlyAndDinnerOnly: true })}
      />,
    );

    expect(
      screen.getByText(
        "昼しか行けない人と夜しか行けない人がいます。どちらかの時間帯では全員がそろいません",
      ),
    ).toBeVisible();
  });

  it("時間帯の5区分それぞれの人数を表示する", () => {
    render(<AdminScreen adminToken={ADMIN_TOKEN} poll={poll()} />);

    const section = screen.getByRole("region", { name: "時間帯の集計" });
    expect(section).toHaveTextContent(
      "昼しか行けない1人昼がいい1人どちらでもいい2人夜がいい0人夜しか行けない1人",
    );
  });

  it("AC7-5 回答者名は名前のみを五十音順に表示する", () => {
    render(<AdminScreen adminToken={ADMIN_TOKEN} poll={poll()} />);

    const section = screen.getByRole("region", {
      name: "回答した人（名前のみ）",
    });
    expect(section).toHaveTextContent(
      "けん、たろう、はなこ、みさき、ゆう（五十音順）",
    );
    expect(section).toHaveTextContent(
      "誰がどのお店・時間帯を選んだかは表示されません",
    );
  });

  it("参加者用URLと依頼文（管理URLを含まない）、「自分も投票する」を表示する", () => {
    render(<AdminScreen adminToken={ADMIN_TOKEN} poll={poll()} />);

    const section = screen.getByRole("region", { name: "参加者に共有" });
    expect(section).toHaveTextContent(
      "https://example.com/p/poll-id-0000000000000a",
    );
    const text = within(section).getByLabelText("投票の依頼文");
    expect(text).toHaveDisplayValue(
      /https:\/\/example\.com\/p\/poll-id-0000000000000a/,
    );
    expect(text).not.toHaveDisplayValue(/\/admin\//);
    expect(
      screen.getByRole("link", { name: "自分も投票する ›" }),
    ).toHaveAttribute("href", "/p/poll-id-0000000000000a");
  });

  it("回答0件なら集計の代わりに案内と共有欄を表示する", () => {
    render(
      <AdminScreen
        adminToken={ADMIN_TOKEN}
        poll={poll({
          answerCount: 0,
          shopTallies: [tally({ shopId: "A" }), tally({ shopId: "B" })],
          respondentNames: [],
        })}
      />,
    );

    expect(
      screen.getByText("まだ回答がありません。参加者用URLを共有しましょう"),
    ).toBeVisible();
    expect(
      screen.getByRole("region", { name: "参加者に共有" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "お店ごとの集計（票数順）" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "回答した人（名前のみ）" }),
    ).not.toBeInTheDocument();
  });

  it("店舗情報を取得できなければ、集計は表示したまま「候補1（情報を取得できませんでした）」と再試行を表示する", () => {
    render(
      <AdminScreen
        adminToken={ADMIN_TOKEN}
        poll={poll({
          shops: null,
          shopTallies: [
            tally({ shopId: "B", position: 2, votes: 3, card: null }),
            tally({ shopId: "A", position: 1, votes: 2, card: null }),
          ],
        })}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "お店の情報を取得できませんでした。時間をおいて再度お試しください",
    );
    expect(screen.getByRole("button", { name: "再試行" })).toBeInTheDocument();
    expect(shopSection()).toHaveTextContent(
      "候補2（情報を取得できませんでした）3票",
    );
    expect(shopSection()).toHaveTextContent(
      "候補1（情報を取得できませんでした）2票",
    );
  });

  it("受付中は各店に「このお店に決定」と「受付を締め切る」を表示する", () => {
    render(<AdminScreen adminToken={ADMIN_TOKEN} poll={poll()} />);

    expect(
      within(shopSection()).getAllByRole("button", { name: "このお店に決定" }),
    ).toHaveLength(2);
    expect(
      screen.getByRole("button", { name: "受付を締め切る" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "受付を再開する" }),
    ).not.toBeInTheDocument();
  });

  it("締切（決定前）は「受付を再開する」を表示する", () => {
    render(
      <AdminScreen adminToken={ADMIN_TOKEN} poll={poll({ state: "closed" })} />,
    );

    expect(
      screen.getByRole("button", { name: "受付を再開する" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "受付を締め切る" }),
    ).not.toBeInTheDocument();
  });

  it("決定後は受付の操作を出さず、決定店以外に「この店に決め直す」を表示する", () => {
    render(
      <AdminScreen
        adminToken={ADMIN_TOKEN}
        poll={poll({ state: "decided", decidedShopId: "B" })}
      />,
    );

    expect(
      screen.queryByRole("region", { name: "受付" }),
    ).not.toBeInTheDocument();
    const shopB = within(shopSection()).getByRole("article", {
      name: "架空店B",
    });
    expect(within(shopB).queryByRole("button")).not.toBeInTheDocument();
    const shopA = within(shopSection()).getByRole("article", {
      name: "架空店A",
    });
    expect(
      within(shopA).getByRole("button", { name: "この店に決め直す" }),
    ).toBeInTheDocument();
  });

  it("回答0件でも受付の操作を表示する", () => {
    render(
      <AdminScreen
        adminToken={ADMIN_TOKEN}
        poll={poll({ answerCount: 0, respondentNames: [] })}
      />,
    );

    expect(
      screen.getByRole("button", { name: "受付を締め切る" }),
    ).toBeInTheDocument();
  });

  describe("決定後（SC-04c）", () => {
    const PAGE_URL = "https://www.hotpepper.jp/strB/";
    const decidedPoll = (override: Partial<AdminPoll> = {}) =>
      poll({
        state: "decided",
        decidedShopId: "B",
        shopTallies: [
          tally({
            shopId: "B",
            position: 2,
            votes: 3,
            card: card("B", PAGE_URL),
          }),
          tally({ shopId: "A", position: 1, votes: 2 }),
        ],
        ...override,
      });
    const decisionSection = () =>
      screen.getByRole("region", { name: "このお店に決定しました" });

    it("AC8-1・AC8-2 決定店のカードと「予約する」欄（電話ボタンなし・ホットペッパーへの案内・空席未確認）を表示する", () => {
      render(<AdminScreen adminToken={ADMIN_TOKEN} poll={decidedPoll()} />);

      expect(
        within(decisionSection()).getByRole("article", { name: "架空店B" }),
      ).toBeInTheDocument();
      const reservation = within(decisionSection()).getByRole("region", {
        name: "予約する",
      });
      expect(reservation).toHaveTextContent(
        "電話番号・ネット予約はホットペッパーの店舗ページで確認できます",
      );
      const link = within(reservation).getByRole("link", {
        name: "ホットペッパーで予約・詳細を見る（別タブで開きます）",
      });
      expect(link).toHaveAttribute("href", PAGE_URL);
      expect(link).toHaveAttribute("target", "_blank");
      expect(reservation).toHaveTextContent(
        "空席・予約: 未確認（お店にご確認ください）",
      );
      expect(
        within(reservation).queryByRole("link", { name: /電話/ }),
      ).not.toBeInTheDocument();
    });

    it("AC5-6 決定告知文に決定店の店名と店舗URLを含み、管理URLを含まない", () => {
      render(<AdminScreen adminToken={ADMIN_TOKEN} poll={decidedPoll()} />);

      const text = within(decisionSection()).getByLabelText("決定の告知文");
      expect(text).toHaveDisplayValue(/【12\/5 同期ごはん】お店が決まりました/);
      expect(text).toHaveDisplayValue(/架空店B/);
      expect(text).toHaveDisplayValue(/https:\/\/www\.hotpepper\.jp\/strB\//);
      expect(text).not.toHaveDisplayValue(/\/admin\//);
      expect(
        within(decisionSection()).getByRole("link", { name: "LINEで送る" }),
      ).toBeInTheDocument();
    });

    it("AC5-6 決め直して別の店の内容が届くと、決定告知文も新しい店の内容になる", () => {
      const { rerender } = render(
        <AdminScreen adminToken={ADMIN_TOKEN} poll={decidedPoll()} />,
      );
      rerender(
        <AdminScreen
          adminToken={ADMIN_TOKEN}
          poll={decidedPoll({ decidedShopId: "A" })}
        />,
      );

      const text = within(decisionSection()).getByLabelText("決定の告知文");
      expect(text).toHaveDisplayValue(/架空店A/);
      expect(text).not.toHaveDisplayValue(/架空店B/);
    });

    it("参加者への共有は折りたたみ、「自分も投票する」は表示しない", () => {
      render(<AdminScreen adminToken={ADMIN_TOKEN} poll={decidedPoll()} />);

      const details = screen
        .getByText("参加者に共有（参加者用URL・依頼文）")
        .closest("details");
      expect(details).not.toBeNull();
      expect(details).not.toHaveAttribute("open");
      expect(
        screen.queryByRole("link", { name: "自分も投票する ›" }),
      ).not.toBeInTheDocument();
    });

    it("店舗URLを取得できなければ、予約のボタンの代わりに再試行を出し、告知文からURLの行を省く", () => {
      render(
        <AdminScreen
          adminToken={ADMIN_TOKEN}
          poll={decidedPoll({
            shopTallies: [tally({ shopId: "B", votes: 3 })],
          })}
        />,
      );

      const reservation = within(decisionSection()).getByRole("region", {
        name: "予約する",
      });
      expect(within(reservation).getByRole("alert")).toHaveTextContent(
        "お店の情報を取得できませんでした",
      );
      expect(
        within(reservation).queryByRole("link", {
          name: /ホットペッパーで予約・詳細を見る/,
        }),
      ).not.toBeInTheDocument();
      expect(
        within(decisionSection()).getByLabelText("決定の告知文"),
      ).not.toHaveDisplayValue(/▼お店の情報/);
    });

    it("決定店の情報を取得できなければ、カード・予約欄・告知文の代わりに再試行を出す", () => {
      render(
        <AdminScreen
          adminToken={ADMIN_TOKEN}
          poll={decidedPoll({
            shopTallies: [tally({ shopId: "B", votes: 3, card: null })],
          })}
        />,
      );

      expect(within(decisionSection()).getByRole("alert")).toHaveTextContent(
        "お店の情報を取得できませんでした",
      );
      expect(
        within(decisionSection()).queryByRole("region", { name: "予約する" }),
      ).not.toBeInTheDocument();
      expect(
        within(decisionSection()).queryByLabelText("決定の告知文"),
      ).not.toBeInTheDocument();
    });

    it("AC8-3 決定前は「決定」セクションと「予約する」欄を表示しない", () => {
      render(
        <AdminScreen
          adminToken={ADMIN_TOKEN}
          poll={poll({ state: "closed" })}
        />,
      );

      expect(
        screen.queryByRole("region", { name: "このお店に決定しました" }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("region", { name: "予約する" }),
      ).not.toBeInTheDocument();
    });
  });
});
