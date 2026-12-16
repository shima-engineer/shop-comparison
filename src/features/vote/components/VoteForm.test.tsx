import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CandidateShop } from "@/features/shop/domain/candidateShop";
import { toShopCardView } from "@/features/shop/domain/toShopCardView";
import type { Shop } from "@/lib/shop";
import type { VoteDraft } from "../schema";
import { VoteForm } from "./VoteForm";

const submitVote = vi.hoisted(() => vi.fn());
const router = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("../actions", () => ({ submitVote }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const POLL_ID = "poll-id-0000000000000a";
const DRAFT_KEY = `vote-draft:${POLL_ID}`;
const onVoted = vi.fn();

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

function renderForm(draft: VoteDraft | null = null) {
  render(
    <VoteForm
      pollId={POLL_ID}
      shops={[available("A1"), { shopId: "B1", status: "unavailable" }]}
      draft={draft}
      onVoted={onVoted}
    />,
  );
}

const savedDraft = (): unknown =>
  JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null");

async function fillForm(nickname = "たろう") {
  await userEvent.click(screen.getByLabelText("昼がいい"));
  const card = screen.getByRole("article", { name: "架空店A1" });
  await userEvent.click(within(card).getByLabelText("このお店に投票"));
  await userEvent.type(screen.getByLabelText("③ ニックネーム"), nickname);
}

const voteButton = () => screen.getByRole("button", { name: "投票する" });

describe("VoteForm（SC-05 投票の入力）", () => {
  beforeEach(() => {
    submitVote.mockReset();
    router.refresh.mockReset();
    onVoted.mockReset();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it("AC6-1 未入力のまま押すと送信せず、各項目にエラーを表示して最初の項目へ移動する", async () => {
    renderForm();
    await userEvent.click(voteButton());

    const alerts = await screen.findAllByRole("alert");
    expect(alerts.map((alert) => alert.textContent)).toEqual([
      "時間帯を選んでください",
      "お店を1つ選んでください",
      "ニックネームを入力してください",
    ]);
    expect(screen.getByLabelText("昼しか行けない")).toHaveFocus();
    expect(submitVote).not.toHaveBeenCalled();
  });

  it("選んだ時間帯・お店・ニックネームを送り、成功したら入力途中の保存を破棄して完了を伝える", async () => {
    submitVote.mockResolvedValue({ ok: true, data: null });
    renderForm();
    await fillForm(" たろう ");
    await userEvent.click(voteButton());

    expect(submitVote).toHaveBeenCalledWith({
      pollId: POLL_ID,
      timeBand: "PREFER_LUNCH",
      shopId: "A1",
      nickname: "たろう",
    });
    await vi.waitFor(() => expect(onVoted).toHaveBeenCalledTimes(1));
    expect(localStorage.getItem(DRAFT_KEY)).toBeNull();
  });

  it("入力途中の内容を投票ページごとに保存する", async () => {
    renderForm();
    await fillForm();

    expect(savedDraft()).toEqual({
      timeBand: "PREFER_LUNCH",
      shopId: "A1",
      nickname: "たろう",
    });
  });

  it("保存していた入力途中の内容を復元する", () => {
    renderForm({ timeBand: "EITHER", shopId: "B1", nickname: "はなこ" });

    expect(screen.getByLabelText("どちらでもいい")).toBeChecked();
    const card = screen.getByRole("article", {
      name: "店舗情報を表示できないお店",
    });
    expect(within(card).getByLabelText("このお店に投票")).toBeChecked();
    expect(screen.getByLabelText("③ ニックネーム")).toHaveValue("はなこ");
  });

  it("情報を取得できないお店も選べる", async () => {
    submitVote.mockResolvedValue({ ok: true, data: null });
    renderForm();
    await userEvent.click(screen.getByLabelText("どちらでもいい"));
    const card = screen.getByRole("article", {
      name: "店舗情報を表示できないお店",
    });
    await userEvent.click(within(card).getByLabelText("このお店に投票"));
    await userEvent.type(screen.getByLabelText("③ ニックネーム"), "はなこ");
    await userEvent.click(voteButton());

    expect(submitVote).toHaveBeenCalledWith(
      expect.objectContaining({ shopId: "B1" }),
    );
  });

  it("AC6-2 同じ名前が使われていたら、ニックネームにエラーを表示して入力を保持する", async () => {
    const message = "この名前はすでに使われています（例: たろう2）";
    submitVote.mockResolvedValue({
      ok: false,
      error: {
        code: "NICKNAME_TAKEN",
        message,
        fieldErrors: { nickname: [message] },
      },
    });
    renderForm();
    await fillForm();
    await userEvent.click(voteButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(screen.getByLabelText("③ ニックネーム")).toHaveValue("たろう");
    expect(screen.getByLabelText("③ ニックネーム")).toHaveFocus();
    expect(screen.getByLabelText("昼がいい")).toBeChecked();
  });

  it("送信時に締め切られていたら案内を表示し、締切の画面に切り替える", async () => {
    submitVote.mockResolvedValue({
      ok: false,
      error: { code: "CLOSED", message: "受付は締め切られました" },
    });
    renderForm();
    await fillForm();
    await userEvent.click(voteButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "受付は締め切られました",
    );
    expect(router.refresh).toHaveBeenCalled();
  });

  it("通信できなければエラーと再試行を表示し、再試行で同じ内容を送る", async () => {
    submitVote.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    renderForm();
    await fillForm();
    await userEvent.click(voteButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "通信できませんでした。電波の良い場所で再試行してください",
    );

    submitVote.mockResolvedValueOnce({ ok: true, data: null });
    await userEvent.click(screen.getByRole("button", { name: "再試行" }));

    expect(submitVote).toHaveBeenCalledTimes(2);
    await vi.waitFor(() => expect(onVoted).toHaveBeenCalledTimes(1));
  });

  it("連打しても投票は1回だけ送る", async () => {
    let resolve: (value: unknown) => void = () => {};
    submitVote.mockReturnValue(new Promise((done) => (resolve = done)));
    renderForm();
    await fillForm();
    const button = voteButton();
    await userEvent.click(button);
    await userEvent.click(button);

    expect(button).toBeDisabled();
    expect(button).toHaveTextContent("送信中…");
    resolve({ ok: true, data: null });
    await vi.waitFor(() => expect(onVoted).toHaveBeenCalledTimes(1));
    expect(submitVote).toHaveBeenCalledTimes(1);
  });
});
