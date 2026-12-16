import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CandidateShop } from "@/features/shop/domain/candidateShop";
import { toShopCardView } from "@/features/shop/domain/toShopCardView";
import type { Shop } from "@/lib/shop";
import type { OwnAnswer } from "../queries";
import { VotePanel } from "./VotePanel";

const submitVote = vi.hoisted(() => vi.fn());
const updateVote = vi.hoisted(() => vi.fn());
const router = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("../actions", () => ({ submitVote, updateVote }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const POLL_ID = "poll-id-0000000000000a";
const ANSWER: OwnAnswer = {
  shopId: "A1",
  timeBand: "PREFER_LUNCH",
  nickname: "たろう",
};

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

const SHOPS = [available("A1"), available("B1")];

describe("VotePanel（SC-05 受付中の入力部分）", () => {
  beforeEach(() => {
    submitVote.mockReset();
    updateVote.mockReset();
    router.refresh.mockReset();
    window.scrollTo = vi.fn();
  });

  it("投票が成功したら「投票しました」を表示し、画面上部へ戻って最新の状態に更新する", async () => {
    submitVote.mockResolvedValue({ ok: true, data: null });
    const { rerender } = render(
      <VotePanel
        pollId={POLL_ID}
        shops={SHOPS}
        answer={null}
        isLimitReached={false}
      />,
    );
    await userEvent.click(screen.getByLabelText("昼がいい"));
    await userEvent.click(
      within(screen.getByRole("article", { name: "架空店A1" })).getByLabelText(
        "このお店に投票",
      ),
    );
    await userEvent.type(screen.getByLabelText("③ ニックネーム"), "たろう");
    await userEvent.click(screen.getByRole("button", { name: "投票する" }));

    expect(await screen.findByRole("status")).toHaveTextContent("投票しました");
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0 });
    expect(router.refresh).toHaveBeenCalled();

    // 再取得で自分の回答が届いても「投票しました」は残る
    rerender(
      <VotePanel
        pollId={POLL_ID}
        shops={SHOPS}
        answer={ANSWER}
        isLimitReached={false}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("投票しました");
    expect(
      screen.getByRole("region", { name: "自分の回答" }),
    ).toHaveTextContent("投票済み: 架空店A1／昼がいい（たろう）");
  });

  it("AC6-3 「変更する」で現在の回答入りの入力欄を出し、変更が成功したら回答済みの表示に戻る", async () => {
    updateVote.mockResolvedValue({ ok: true, data: null });
    render(
      <VotePanel
        pollId={POLL_ID}
        shops={SHOPS}
        answer={ANSWER}
        isLimitReached={false}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "変更する" }));

    expect(screen.getByLabelText("昼がいい")).toBeChecked();
    expect(screen.queryByLabelText("③ ニックネーム")).not.toBeInTheDocument();

    await userEvent.click(screen.getByLabelText("夜がいい"));
    await userEvent.click(screen.getByRole("button", { name: "投票する" }));

    expect(await screen.findByRole("status")).toHaveTextContent("投票しました");
    expect(router.refresh).toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: "変更する" }),
    ).toBeInTheDocument();
  });
});
