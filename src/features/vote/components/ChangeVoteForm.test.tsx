import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CandidateShop } from "@/features/shop/domain/candidateShop";
import { toShopCardView } from "@/features/shop/domain/toShopCardView";
import type { Shop } from "@/lib/shop";
import { ChangeVoteForm } from "./ChangeVoteForm";

const updateVote = vi.hoisted(() => vi.fn());
const router = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("../actions", () => ({ updateVote }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const POLL_ID = "poll-id-0000000000000a";
const onChanged = vi.fn();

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

function renderForm() {
  render(
    <ChangeVoteForm
      pollId={POLL_ID}
      shops={[available("A1"), available("B1")]}
      answer={{ shopId: "A1", timeBand: "PREFER_LUNCH", nickname: "たろう" }}
      onChanged={onChanged}
    />,
  );
}

const shopChoice = (name: string) =>
  within(screen.getByRole("article", { name })).getByLabelText(
    "このお店に投票",
  );

describe("ChangeVoteForm（SC-05 投票内容の変更）", () => {
  beforeEach(() => {
    updateVote.mockReset();
    router.refresh.mockReset();
    onChanged.mockReset();
  });

  it("AC6-3 現在の回答が入った状態で表示し、ニックネームの入力欄は出さない", () => {
    renderForm();

    expect(screen.getByLabelText("昼がいい")).toBeChecked();
    expect(shopChoice("架空店A1")).toBeChecked();
    expect(screen.queryByLabelText("③ ニックネーム")).not.toBeInTheDocument();
  });

  it("変更した時間帯・お店を送り、成功したら完了を伝える", async () => {
    updateVote.mockResolvedValue({ ok: true, data: null });
    renderForm();
    await userEvent.click(screen.getByLabelText("夜しか行けない"));
    await userEvent.click(shopChoice("架空店B1"));
    await userEvent.click(screen.getByRole("button", { name: "投票する" }));

    expect(updateVote).toHaveBeenCalledWith({
      pollId: POLL_ID,
      timeBand: "DINNER_ONLY",
      shopId: "B1",
    });
    await vi.waitFor(() => expect(onChanged).toHaveBeenCalledTimes(1));
  });

  it("送信時に締め切られていたら案内を表示し、締切の画面に切り替える", async () => {
    updateVote.mockResolvedValue({
      ok: false,
      error: { code: "CLOSED", message: "受付は締め切られました" },
    });
    renderForm();
    await userEvent.click(screen.getByRole("button", { name: "投票する" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "受付は締め切られました",
    );
    expect(router.refresh).toHaveBeenCalled();
    expect(onChanged).not.toHaveBeenCalled();
  });

  it("通信できなければエラーと再試行を表示し、入力を保持する", async () => {
    updateVote.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    renderForm();
    await userEvent.click(screen.getByLabelText("どちらでもいい"));
    await userEvent.click(screen.getByRole("button", { name: "投票する" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "通信できませんでした。電波の良い場所で再試行してください",
    );
    expect(screen.getByLabelText("どちらでもいい")).toBeChecked();
  });
});
