import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { CandidateBar } from "./CandidateBar";
import { CandidateToggle } from "./CandidateToggle";

function renderShops(shopIds: string[]) {
  return render(
    <>
      {shopIds.map((shopId) => (
        <section key={shopId} aria-label={shopId}>
          <CandidateToggle shopId={shopId} />
        </section>
      ))}
      <CandidateBar />
    </>,
  );
}

const addButtons = () =>
  screen.queryAllByRole("button", { name: "候補に追加" });

function firstAddButton(): HTMLElement {
  const [button] = addButtons();
  if (!button) throw new Error("「候補に追加」ボタンがありません");
  return button;
}

describe("CandidateToggle・CandidateBar（候補の選択）", () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  it("未選択のときは「あと2店選んでください」で、「候補を確認する」は押せない", () => {
    renderShops(["J1"]);
    expect(screen.getByText("候補 0/5店")).toBeInTheDocument();
    expect(screen.getByText("あと2店選んでください")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "候補を確認する" }),
    ).toBeDisabled();
  });

  it("AC3-1 1店選択時は「候補を確認する」が無効で、「あと1店選んでください」が表示される", async () => {
    renderShops(["J1", "J2"]);
    await userEvent.click(firstAddButton());

    expect(screen.getByText("候補 1/5店")).toBeInTheDocument();
    expect(screen.getByText("あと1店選んでください")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "候補を確認する" }),
    ).toBeDisabled();
    expect(screen.getByText("✓ 候補に追加済み")).toBeInTheDocument();
  });

  it("2店選ぶと「候補を確認する」で候補確認画面へ進める", async () => {
    renderShops(["J1", "J2"]);
    await userEvent.click(firstAddButton());
    await userEvent.click(firstAddButton());

    expect(screen.getByText("候補 2/5店")).toBeInTheDocument();
    expect(screen.queryByText(/選んでください/)).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "候補を確認する" }),
    ).toHaveAttribute("href", "/new");
  });

  it("AC3-2 5店選択時、6店目の「候補に追加」が無効になり「候補は5店までです」を表示する", async () => {
    renderShops(["J1", "J2", "J3", "J4", "J5", "J6"]);
    for (let i = 0; i < 5; i++) {
      await userEvent.click(firstAddButton());
    }

    expect(screen.getByText("候補 5/5店")).toBeInTheDocument();
    expect(addButtons()).toHaveLength(1);
    expect(firstAddButton()).toBeDisabled();
    expect(screen.getByText("候補は5店までです")).toBeInTheDocument();
  });

  it("「候補から外す」で件数が減り、追加できる状態に戻る", async () => {
    renderShops(["J1", "J2"]);
    await userEvent.click(firstAddButton());
    await userEvent.click(screen.getByRole("button", { name: "候補から外す" }));

    expect(screen.getByText("候補 0/5店")).toBeInTheDocument();
    expect(addButtons()).toHaveLength(2);
  });
});
