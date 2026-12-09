import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ActionResult } from "@/lib/actionResult";
import type { Shop, ShopMasters } from "@/lib/shop";
import {
  toSearchResultShop,
  type SearchResult,
} from "../domain/searchResultShop";
import { saveSearch } from "../hooks/useSavedSearch";
import { ShopSearch } from "./ShopSearch";

const searchShops = vi.hoisted(() => vi.fn());
vi.mock("../actions", () => ({ searchShops }));

const masters: ShopMasters = {
  areas: [
    { code: "A1", name: "渋谷" },
    { code: "A2", name: "新宿" },
  ],
  genres: [{ code: "G1", name: "居酒屋" }],
  budgets: [{ code: "B1", name: "3001～4000円" }],
};

const baseShop: Shop = {
  id: "",
  name: "",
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

function makeResult(count: number, total = count): SearchResult {
  return {
    total,
    shops: Array.from({ length: count }, (_, index) =>
      toSearchResultShop({
        ...baseShop,
        id: `J${index + 1}`,
        name: `架空店${index + 1}`,
        capacity: index + 1,
      }),
    ),
  };
}

const success = (data: SearchResult): ActionResult<SearchResult> => ({
  ok: true,
  data,
});

const cardNames = () =>
  screen
    .queryAllByRole("article")
    .map((card) => card.getAttribute("aria-label"));

async function chooseShibuya() {
  await userEvent.click(
    screen.getByRole("button", { name: "エリアを選ぶ（5つまで）" }),
  );
  const dialog = screen.getByRole("dialog");
  await userEvent.click(within(dialog).getByLabelText("渋谷"));
  await userEvent.click(within(dialog).getByRole("button", { name: "決定" }));
}

async function searchShibuya() {
  render(<ShopSearch masters={masters} />);
  await chooseShibuya();
  await userEvent.click(screen.getByRole("button", { name: "検索" }));
}

describe("ShopSearch（SC-01 検索の実行と結果）", () => {
  beforeEach(() => {
    searchShops.mockReset();
  });
  afterEach(() => {
    window.sessionStorage.clear();
  });

  it("未検索のときは結果欄に案内を表示する", () => {
    render(<ShopSearch masters={masters} />);
    expect(
      screen.getByText("エリアを選んで検索してください"),
    ).toBeInTheDocument();
  });

  it("検索すると結果を表示し、条件を1行の要約に折りたたむ。「条件を変更」で開く", async () => {
    searchShops.mockResolvedValue(success(makeResult(3)));
    await searchShibuya();

    expect(searchShops).toHaveBeenCalledWith({ areaCodes: ["A1"] });
    expect(await screen.findByText("条件に合うお店: 3件")).toBeInTheDocument();
    expect(cardNames()).toEqual(["架空店1", "架空店2", "架空店3"]);
    expect(screen.getByText("ホットペッパーのおすすめ順")).toBeInTheDocument();
    expect(
      screen.getByText("空席・予約はすべて未確認です。お店にご確認ください"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("画像提供：ホットペッパー グルメ"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "検索" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("渋谷", { selector: "p" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "条件を変更" }));
    expect(screen.getByRole("button", { name: "検索" })).toBeVisible();
  });

  it("渡された操作部分を、各カードの下に店舗IDを付けて差し込む", async () => {
    searchShops.mockResolvedValue(success(makeResult(2)));
    render(
      <ShopSearch
        masters={masters}
        cardAction={({ shopId }) => <p>操作:{shopId}</p>}
      />,
    );
    await chooseShibuya();
    await userEvent.click(screen.getByRole("button", { name: "検索" }));

    const [first] = await screen.findAllByRole("article");
    expect(
      within(first ?? document.body).getByText("操作:J1"),
    ).toBeInTheDocument();
    expect(screen.getByText("操作:J2")).toBeInTheDocument();
  });

  it("AC1-3 20件ずつ表示し、「もっと見る」で追加する。100件を超えて追加せず、APIを呼ばない", async () => {
    searchShops.mockResolvedValue(success(makeResult(100, 150)));
    await searchShibuya();

    expect(
      await screen.findByText("条件に合うお店: 150件中100件まで表示"),
    ).toBeInTheDocument();
    expect(cardNames()).toHaveLength(20);

    for (const expected of [40, 60, 80, 100]) {
      await userEvent.click(screen.getByRole("button", { name: "もっと見る" }));
      expect(cardNames()).toHaveLength(expected);
    }
    expect(
      screen.queryByRole("button", { name: "もっと見る" }),
    ).not.toBeInTheDocument();
    expect(searchShops).toHaveBeenCalledTimes(1);
  });

  it("21件のときは「もっと見る」で残りの1件を表示する", async () => {
    searchShops.mockResolvedValue(success(makeResult(21)));
    await searchShibuya();

    expect(await screen.findAllByRole("article")).toHaveLength(20);
    await userEvent.click(screen.getByRole("button", { name: "もっと見る" }));
    expect(cardNames()).toHaveLength(21);
    expect(
      screen.queryByRole("button", { name: "もっと見る" }),
    ).not.toBeInTheDocument();
  });

  it("20件ちょうどのときは「もっと見る」を表示しない", async () => {
    searchShops.mockResolvedValue(success(makeResult(20)));
    await searchShibuya();

    expect(await screen.findAllByRole("article")).toHaveLength(20);
    expect(
      screen.queryByRole("button", { name: "もっと見る" }),
    ).not.toBeInTheDocument();
  });

  it("並び順を変えると、APIを呼ばずに取得済みの結果を並び替える", async () => {
    searchShops.mockResolvedValue(success(makeResult(3)));
    await searchShibuya();
    await screen.findByText("条件に合うお店: 3件");

    await userEvent.selectOptions(screen.getByLabelText("並び順"), "capacity");

    expect(cardNames()).toEqual(["架空店3", "架空店2", "架空店1"]);
    expect(
      screen.queryByText("ホットペッパーのおすすめ順"),
    ).not.toBeInTheDocument();
    expect(searchShops).toHaveBeenCalledTimes(1);
  });

  it("AC1-4 0件のとき、空状態のメッセージを表示し、入力した条件を残す", async () => {
    searchShops.mockResolvedValue(success(makeResult(0)));
    await searchShibuya();

    expect(
      await screen.findByText(
        "条件に合うお店が見つかりませんでした。こだわり条件やキーワードを減らしてみてください",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "検索" })).toBeVisible();
    expect(screen.getByRole("button", { name: "渋谷" })).toBeVisible();
  });

  it("AC1-5 API失敗時はエラーと再試行を表示し、再試行で同じ条件で再検索する", async () => {
    searchShops.mockResolvedValueOnce({
      ok: false,
      error: {
        code: "EXTERNAL_API",
        message: "お店の情報を取得できませんでした",
      },
    });
    await searchShibuya();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "お店の情報を取得できませんでした",
    );
    expect(screen.getByRole("button", { name: "渋谷" })).toBeVisible();

    searchShops.mockResolvedValueOnce(success(makeResult(1)));
    await userEvent.click(screen.getByRole("button", { name: "再試行" }));

    expect(await screen.findByText("条件に合うお店: 1件")).toBeInTheDocument();
    expect(searchShops).toHaveBeenNthCalledWith(2, { areaCodes: ["A1"] });
  });

  it("Server Action を呼べない場合は通信エラーを表示する", async () => {
    searchShops.mockRejectedValue(new TypeError("Failed to fetch"));
    await searchShibuya();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "通信できませんでした。電波の良い場所で再試行してください",
    );
  });

  it("AC1-6 検索中に検索ボタンを連打しても、検索は1回だけ実行される", async () => {
    let resolve: (value: ActionResult<SearchResult>) => void = () => {};
    searchShops.mockReturnValue(
      new Promise((r) => {
        resolve = r;
      }),
    );
    render(<ShopSearch masters={masters} />);
    await chooseShibuya();

    const button = screen.getByRole("button", { name: "検索" });
    fireEvent.click(button);
    fireEvent.click(button);
    fireEvent.click(button);

    expect(await screen.findByLabelText("検索中")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "検索中…" })).toBeDisabled();

    resolve(success(makeResult(1)));
    expect(await screen.findByText("条件に合うお店: 1件")).toBeInTheDocument();
    expect(searchShops).toHaveBeenCalledTimes(1);
  });

  it("AC1-7 戻ったとき、保存した検索条件・結果・並び順・表示件数を復元する", async () => {
    searchShops.mockResolvedValue(success(makeResult(45)));
    const { unmount } = render(<ShopSearch masters={masters} />);
    await chooseShibuya();
    await userEvent.click(screen.getByLabelText("禁煙席あり"));
    await userEvent.click(screen.getByRole("button", { name: "検索" }));
    await screen.findByText("条件に合うお店: 45件");
    await userEvent.selectOptions(screen.getByLabelText("並び順"), "capacity");
    await userEvent.click(screen.getByRole("button", { name: "もっと見る" }));
    unmount();

    render(<ShopSearch masters={masters} />);

    expect(screen.getByText("渋谷／禁煙席あり")).toBeInTheDocument();
    expect(screen.getByText("条件に合うお店: 45件")).toBeInTheDocument();
    expect(screen.getByLabelText("並び順")).toHaveValue("capacity");
    expect(cardNames()).toHaveLength(40);
    expect(cardNames()[0]).toBe("架空店45");

    await userEvent.click(screen.getByRole("button", { name: "条件を変更" }));
    expect(screen.getByRole("button", { name: "渋谷" })).toBeVisible();
    expect(screen.getByLabelText("禁煙席あり")).toBeChecked();
    expect(searchShops).toHaveBeenCalledTimes(1);
  });

  it("保存した結果が0件の場合は、条件を開いたまま復元する", () => {
    saveSearch({
      conditions: { areaCodes: ["A1"] },
      result: makeResult(0),
      sortOrder: "recommended",
      visibleCount: 20,
    });
    render(<ShopSearch masters={masters} />);

    expect(screen.getByRole("button", { name: "検索" })).toBeVisible();
    expect(
      screen.getByText(/条件に合うお店が見つかりませんでした/),
    ).toBeInTheDocument();
  });
});
