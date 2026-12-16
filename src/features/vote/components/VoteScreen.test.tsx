import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ParticipantPoll } from "@/features/poll/queries";
import type { CandidateShop } from "@/features/shop/domain/candidateShop";
import { toShopCardView } from "@/features/shop/domain/toShopCardView";
import type { Shop } from "@/lib/shop";
import type { OwnAnswer } from "../queries";
import { VoteScreen } from "./VoteScreen";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("../actions", () => ({ submitVote: vi.fn(), updateVote: vi.fn() }));

function available(shopId: string): CandidateShop {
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
    pageUrl: null,
  };
  return { shopId, status: "available", card: toShopCardView(shop) };
}

function poll(override: Partial<ParticipantPoll> = {}): ParticipantPoll {
  return {
    pollId: "poll-id-0000000000000a",
    pollUrl: "https://example.com/p/poll-id-0000000000000a",
    title: "12/5 同期ごはん",
    state: "open",
    answerCount: 4,
    expectedParticipants: 6,
    shopIds: ["A", "B", "C"],
    shops: [available("A"), available("B"), available("C")],
    decidedShopId: null,
    ...override,
  };
}

const ANSWER: OwnAnswer = {
  shopId: "B",
  timeBand: "PREFER_LUNCH",
  nickname: "たろう",
};

const cardNames = () =>
  screen
    .queryAllByRole("article")
    .map((card) => card.getAttribute("aria-label"));

describe("VoteScreen（SC-05 投票画面）", () => {
  it("受付中はタイトル・状態・回答人数と、候補を作成時の順に表示し、投票の入力欄を出す", () => {
    render(<VoteScreen poll={poll()} answer={null} />);

    expect(
      screen.getByRole("heading", { name: "12/5 同期ごはん" }),
    ).toBeInTheDocument();
    expect(screen.getByText("受付中")).toBeInTheDocument();
    expect(screen.getByText("回答 4/6人")).toBeInTheDocument();
    expect(cardNames()).toEqual(["架空店A", "架空店B", "架空店C"]);
    expect(
      screen.getByText("画像提供：ホットペッパー グルメ"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("受付は締め切られました"),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "投票する" }),
    ).toBeInTheDocument();
  });

  it("AC6-8 回答が30件に達していたら、入力欄の代わりに上限の案内を表示する", () => {
    render(
      <VoteScreen
        poll={poll({ answerCount: 30, expectedParticipants: 30 })}
        answer={null}
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      "回答数の上限に達しました。幹事に連絡してください",
    );
    expect(
      screen.queryByRole("button", { name: "投票する" }),
    ).not.toBeInTheDocument();
    expect(cardNames()).toEqual(["架空店A", "架空店B", "架空店C"]);
  });

  it("回答が29件なら投票できる", () => {
    render(<VoteScreen poll={poll({ answerCount: 29 })} answer={null} />);
    expect(
      screen.getByRole("button", { name: "投票する" }),
    ).toBeInTheDocument();
  });

  it("AC6-6 締切後は締切の表示になり、候補は閲覧のみ", () => {
    render(<VoteScreen poll={poll({ state: "closed" })} answer={null} />);

    expect(screen.getByText("締切")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "受付は締め切られました",
    );
    expect(cardNames()).toEqual(["架空店A", "架空店B", "架空店C"]);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("AC6-7 決定後は決定店のみを表示する", () => {
    render(
      <VoteScreen
        poll={poll({ state: "decided", decidedShopId: "B" })}
        answer={null}
      />,
    );

    expect(screen.getByText("決定済み")).toBeInTheDocument();
    const section = screen.getByRole("region", {
      name: "このお店に決まりました",
    });
    expect(within(section).getAllByRole("article")).toHaveLength(1);
    expect(cardNames()).toEqual(["架空店B"]);
  });

  it("参加予定人数が未入力なら「回答 n人」", () => {
    render(
      <VoteScreen poll={poll({ expectedParticipants: null })} answer={null} />,
    );
    expect(screen.getByText("回答 4人")).toBeInTheDocument();
  });

  it("取得できない店舗は「情報を取得できないお店」として表示する", () => {
    render(
      <VoteScreen
        poll={poll({
          shops: [available("A"), { shopId: "B", status: "unavailable" }],
        })}
        answer={null}
      />,
    );

    expect(cardNames()).toEqual(["架空店A", "店舗情報を表示できないお店"]);
    expect(
      screen.getByText("このお店の情報は取得できません"),
    ).toBeInTheDocument();
  });

  it("店舗情報を取得できなければエラーと再試行を表示し、候補は表示しない", () => {
    render(<VoteScreen poll={poll({ shops: null })} answer={null} />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "お店の情報を取得できませんでした。時間をおいて再度お試しください",
    );
    expect(screen.getByRole("button", { name: "再試行" })).toBeInTheDocument();
    expect(cardNames()).toEqual([]);
  });

  it("AC6-3 回答済みなら自分の回答と「変更する」を表示し、候補は閲覧のみ", () => {
    render(<VoteScreen poll={poll()} answer={ANSWER} />);

    expect(
      screen.getByRole("region", { name: "自分の回答" }),
    ).toHaveTextContent("投票済み: 架空店B／昼がいい（たろう）");
    expect(
      screen.getByRole("button", { name: "変更する" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "投票する" }),
    ).not.toBeInTheDocument();
    expect(cardNames()).toEqual(["架空店A", "架空店B", "架空店C"]);
  });

  it("回答が30件に達していても、回答済みなら変更できる", () => {
    render(<VoteScreen poll={poll({ answerCount: 30 })} answer={ANSWER} />);

    expect(
      screen.getByRole("button", { name: "変更する" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("回答数の上限に達しました。幹事に連絡してください"),
    ).not.toBeInTheDocument();
  });

  it("AC6-6 締切後は自分の回答を表示し、変更はできない", () => {
    render(<VoteScreen poll={poll({ state: "closed" })} answer={ANSWER} />);

    expect(
      screen.getByRole("region", { name: "自分の回答" }),
    ).toHaveTextContent("あなたの回答: 架空店B／昼がいい（たろう）");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("AC6-7 決定後は自分の回答を表示しない", () => {
    render(
      <VoteScreen
        poll={poll({ state: "decided", decidedShopId: "A" })}
        answer={ANSWER}
      />,
    );

    expect(
      screen.queryByRole("region", { name: "自分の回答" }),
    ).not.toBeInTheDocument();
  });

  it("選んだお店の情報を取得できなければ、店名の代わりに案内を表示する", () => {
    render(
      <VoteScreen
        poll={poll({
          shops: [available("A"), { shopId: "B", status: "unavailable" }],
        })}
        answer={ANSWER}
      />,
    );

    expect(
      screen.getByRole("region", { name: "自分の回答" }),
    ).toHaveTextContent("投票済み: このお店の情報は取得できません／昼がいい");
  });
});
