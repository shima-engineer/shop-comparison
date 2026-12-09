import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Shop } from "@/lib/shop";
import { toShopCardView } from "@/features/shop/domain/toShopCardView";
import type { CandidateShop } from "../domain/candidateShop";
import { CandidateReview } from "./CandidateReview";

const getCandidateShops = vi.hoisted(() => vi.fn());
vi.mock("../actions", () => ({ getCandidateShops }));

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

function storeCandidates(shopIds: string[]) {
  window.localStorage.setItem(
    "candidates",
    JSON.stringify({ shopIds, updatedAt: Date.now() }),
  );
}

const cardNames = () =>
  screen
    .queryAllByRole("article")
    .map((card) => card.getAttribute("aria-label"));

describe("CandidateReview（SC-02 候補確認）", () => {
  beforeEach(() => {
    getCandidateShops.mockReset();
  });
  afterEach(() => {
    window.localStorage.clear();
  });

  it("候補がないときは「候補が選ばれていません」と「お店を探す」を表示する", () => {
    render(<CandidateReview />);
    expect(screen.getByText("候補が選ばれていません")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "お店を探す" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(getCandidateShops).not.toHaveBeenCalled();
  });

  it("AC3-4 保存した候補を選んだ順に、APIから取得した店舗情報で表示する", async () => {
    storeCandidates(["B", "A", "C"]);
    getCandidateShops.mockResolvedValue({
      ok: true,
      data: [available("B"), available("A"), available("C")],
    });
    render(<CandidateReview />);

    expect(screen.getByLabelText("お店の情報を読み込み中")).toBeInTheDocument();
    expect(await screen.findByText("架空店B")).toBeInTheDocument();
    expect(getCandidateShops).toHaveBeenCalledWith(["B", "A", "C"]);
    expect(
      screen.getByRole("heading", { name: "候補のお店（3店）" }),
    ).toBeInTheDocument();
    expect(cardNames()).toEqual(["架空店B", "架空店A", "架空店C"]);
    expect(
      screen.getByText("空席・予約はすべて未確認です。お店にご確認ください"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("画像提供：ホットペッパー グルメ"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "＋ 候補を追加する" }),
    ).toHaveAttribute("href", "/");
  });

  it("一覧の下に差し込んだ部品へ、選んだ店舗IDと選択の破棄を渡す", async () => {
    storeCandidates(["B", "A"]);
    getCandidateShops.mockResolvedValue({
      ok: true,
      data: [available("B"), available("A")],
    });
    render(
      <CandidateReview
        footer={({ shopIds, clearCandidates }) => (
          <button type="button" onClick={clearCandidates}>
            作成:{shopIds.join(",")}
          </button>
        )}
      />,
    );

    await userEvent.click(
      await screen.findByRole("button", { name: "作成:B,A" }),
    );

    expect(screen.getByText("候補が選ばれていません")).toBeInTheDocument();
  });

  it("AC3-5 「候補から外す」と件数が減り、保存した選択からも外れる。APIは呼び直さない", async () => {
    storeCandidates(["A", "B", "C"]);
    getCandidateShops.mockResolvedValue({
      ok: true,
      data: [available("A"), available("B"), available("C")],
    });
    render(<CandidateReview />);
    const cardA = await screen.findByRole("article", { name: "架空店A" });

    await userEvent.click(
      within(cardA).getByRole("button", { name: "候補から外す" }),
    );

    expect(
      screen.getByRole("heading", { name: "候補のお店（2店）" }),
    ).toBeInTheDocument();
    expect(cardNames()).toEqual(["架空店B", "架空店C"]);
    expect(
      JSON.parse(window.localStorage.getItem("candidates") ?? "").shopIds,
    ).toEqual(["B", "C"]);
    expect(getCandidateShops).toHaveBeenCalledTimes(1);
  });

  it("候補が2店未満になると「候補を2店以上選んでください」を表示する", async () => {
    storeCandidates(["A", "B"]);
    getCandidateShops.mockResolvedValue({
      ok: true,
      data: [available("A"), available("B")],
    });
    render(<CandidateReview />);
    expect(
      screen.queryByText("候補を2店以上選んでください"),
    ).not.toBeInTheDocument();

    const cardA = await screen.findByRole("article", { name: "架空店A" });
    await userEvent.click(
      within(cardA).getByRole("button", { name: "候補から外す" }),
    );

    expect(screen.getByText("候補を2店以上選んでください")).toBeInTheDocument();
  });

  it("5店選んでいるときは「＋ 候補を追加する」を表示しない", async () => {
    const ids = ["A", "B", "C", "D", "E"];
    storeCandidates(ids);
    getCandidateShops.mockResolvedValue({ ok: true, data: ids.map(available) });
    render(<CandidateReview />);

    expect(await screen.findByText("架空店E")).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "＋ 候補を追加する" }),
    ).not.toBeInTheDocument();
  });

  it("取得できない店舗は「このお店の情報は取得できません」と表示し、外せる", async () => {
    storeCandidates(["A", "X"]);
    getCandidateShops.mockResolvedValue({
      ok: true,
      data: [available("A"), { shopId: "X", status: "unavailable" }],
    });
    render(<CandidateReview />);

    const unavailable = await screen.findByRole("article", {
      name: "店舗情報を表示できないお店",
    });
    expect(unavailable).toHaveTextContent("このお店の情報は取得できません");
    await userEvent.click(
      within(unavailable).getByRole("button", { name: "候補から外す" }),
    );
    expect(cardNames()).toEqual(["架空店A"]);
  });

  it("取得に失敗したときは店名なしのカードとエラーを表示し、候補から外さない。再試行で再取得する", async () => {
    storeCandidates(["A", "B"]);
    getCandidateShops.mockResolvedValueOnce({
      ok: false,
      error: {
        code: "EXTERNAL_API",
        message: "お店の情報を取得できませんでした",
      },
    });
    render(<CandidateReview />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "お店の情報を取得できませんでした",
    );
    expect(
      screen.getAllByRole("article", { name: "店舗情報を表示できないお店" }),
    ).toHaveLength(2);
    expect(
      screen.getByRole("heading", { name: "候補のお店（2店）" }),
    ).toBeInTheDocument();

    getCandidateShops.mockResolvedValueOnce({
      ok: true,
      data: [available("A"), available("B")],
    });
    await userEvent.click(screen.getByRole("button", { name: "再試行" }));

    expect(await screen.findByText("架空店A")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(getCandidateShops).toHaveBeenCalledTimes(2);
  });

  it("Server Action を呼べない場合は通信エラーを表示する", async () => {
    storeCandidates(["A", "B"]);
    getCandidateShops.mockRejectedValue(new TypeError("Failed to fetch"));
    render(<CandidateReview />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "通信できませんでした。電波の良い場所で再試行してください",
    );
  });
});
