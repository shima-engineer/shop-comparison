import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ShopMasters } from "@/lib/shop";
import { SearchForm } from "./SearchForm";

const masters: ShopMasters = {
  areas: [
    { code: "A1", name: "渋谷" },
    { code: "A2", name: "新宿" },
  ],
  genres: [{ code: "G1", name: "居酒屋" }],
  budgets: [{ code: "B1", name: "3001～4000円" }],
};

describe("SearchForm（SC-01 検索条件）", () => {
  it("マスタの選択肢を表示する", () => {
    render(<SearchForm masters={masters} onSearch={vi.fn()} />);
    expect(screen.getByRole("option", { name: "居酒屋" })).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: "3001～4000円" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("予算（夜の目安）")).toBeInTheDocument();
  });

  it("AC1-1 エリア未選択で検索すると、検索せずにエラーを表示する", async () => {
    const onSearch = vi.fn();
    render(<SearchForm masters={masters} onSearch={onSearch} />);
    await userEvent.click(screen.getByRole("button", { name: "検索" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "エリアを選択してください",
    );
    expect(onSearch).not.toHaveBeenCalled();
  });

  it("入力した条件を検索条件として渡す", async () => {
    const onSearch = vi.fn();
    render(<SearchForm masters={masters} onSearch={onSearch} />);

    await userEvent.click(
      screen.getByRole("button", { name: "エリアを選ぶ（5つまで）" }),
    );
    const dialog = screen.getByRole("dialog");
    await userEvent.click(within(dialog).getByLabelText("渋谷"));
    await userEvent.click(within(dialog).getByRole("button", { name: "決定" }));
    await userEvent.type(screen.getByLabelText("キーワード"), "  焼鳥 ");
    await userEvent.selectOptions(screen.getByLabelText("ジャンル"), "G1");
    await userEvent.click(screen.getByLabelText("禁煙席あり"));
    await userEvent.click(screen.getByRole("button", { name: "検索" }));

    expect(onSearch).toHaveBeenCalledWith({
      areaCodes: ["A1"],
      keyword: "焼鳥",
      genreCode: "G1",
      nonSmoking: true,
    });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("キーワードは50文字で入力が止まる", () => {
    render(<SearchForm masters={masters} onSearch={vi.fn()} />);
    expect(screen.getByLabelText("キーワード")).toHaveAttribute(
      "maxLength",
      "50",
    );
  });
});
