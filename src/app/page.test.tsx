import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import HomePage from "./page";

// マスタを取得するサーバー部品は結合の対象外のため、置き換えてページの構成のみを確認する
vi.mock("@/features/search/components/SearchFormLoader", () => ({
  SearchFormLoader: () => <div>検索フォーム</div>,
}));

describe("HomePage（SC-01）", () => {
  it("導入文と検索フォームを表示する", () => {
    render(<HomePage />);
    expect(
      screen.getByRole("heading", { level: 1, name: "お店を探す" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "条件を選んで候補を選ぶだけで、LINEで送れる投票ページが作れます",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("検索フォーム")).toBeInTheDocument();
  });
});
