import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdminFeedbackMessage } from "./AdminFeedbackMessage";
import { AdminFeedbackProvider } from "./AdminFeedbackProvider";
import { ConfirmActionButton } from "./ConfirmActionButton";

const router = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const action = vi.fn();

function renderButton() {
  render(
    <AdminFeedbackProvider>
      <AdminFeedbackMessage />
      <ConfirmActionButton
        label="受付を締め切る"
        title="受付を締め切りますか？"
        description="参加者は投票・変更ができなくなります。決定前なら再開できます。"
        confirmLabel="締め切る"
        successMessage="受付を締め切りました"
        action={action}
        input={{ adminToken: "token" }}
      />
    </AdminFeedbackProvider>,
  );
}

const openDialog = () =>
  userEvent.click(screen.getByRole("button", { name: "受付を締め切る" }));

describe("ConfirmActionButton（M-02 確認ダイアログ）", () => {
  beforeEach(() => {
    action.mockReset();
    router.refresh.mockReset();
    window.scrollTo = vi.fn();
  });

  it("押すと確認ダイアログを表示し、キャンセルでは何もしない", async () => {
    renderButton();
    await openDialog();

    const dialog = screen.getByRole("alertdialog", {
      name: "受付を締め切りますか？",
    });
    expect(dialog).toHaveTextContent(
      "参加者は投票・変更ができなくなります。決定前なら再開できます。",
    );
    await userEvent.click(screen.getByRole("button", { name: "キャンセル" }));

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(action).not.toHaveBeenCalled();
  });

  it("実行すると入力を送り、成功したら画面上部に完了を表示して画面を更新する", async () => {
    action.mockResolvedValue({ ok: true, data: null });
    renderButton();
    await openDialog();
    await userEvent.click(screen.getByRole("button", { name: "締め切る" }));

    expect(action).toHaveBeenCalledWith({ adminToken: "token" });
    expect(await screen.findByRole("status")).toHaveTextContent(
      "受付を締め切りました",
    );
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(router.refresh).toHaveBeenCalled();
  });

  it("失敗したらダイアログを閉じずにエラーと再試行を表示し、再試行で送り直す", async () => {
    action.mockResolvedValueOnce({
      ok: false,
      error: { code: "UNEXPECTED", message: "操作できませんでした" },
    });
    renderButton();
    await openDialog();
    await userEvent.click(screen.getByRole("button", { name: "締め切る" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "操作できませんでした",
    );
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    expect(router.refresh).not.toHaveBeenCalled();

    action.mockResolvedValueOnce({ ok: true, data: null });
    await userEvent.click(screen.getByRole("button", { name: "再試行" }));

    expect(action).toHaveBeenCalledTimes(2);
    expect(await screen.findByRole("status")).toHaveTextContent(
      "受付を締め切りました",
    );
  });

  it("通信できなければエラーを表示する", async () => {
    action.mockRejectedValue(new TypeError("Failed to fetch"));
    renderButton();
    await openDialog();
    await userEvent.click(screen.getByRole("button", { name: "締め切る" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "通信できませんでした。電波の良い場所で再試行してください",
    );
  });

  it("別のタブで操作済みなど現在の状態でできない操作なら、エラーを表示して画面を最新にする", async () => {
    action.mockResolvedValue({
      ok: false,
      error: {
        code: "VALIDATION",
        message: "現在の状態ではこの操作はできません。画面を更新してください",
      },
    });
    renderButton();
    await openDialog();
    await userEvent.click(screen.getByRole("button", { name: "締め切る" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "現在の状態ではこの操作はできません。画面を更新してください",
    );
    expect(router.refresh).toHaveBeenCalled();
  });

  it("同じボタンで2回成功しても、そのたびに画面を最新にする", async () => {
    action.mockResolvedValue({ ok: true, data: null });
    renderButton();
    for (let count = 1; count <= 2; count += 1) {
      await openDialog();
      await userEvent.click(screen.getByRole("button", { name: "締め切る" }));
      await vi.waitFor(() =>
        expect(router.refresh).toHaveBeenCalledTimes(count),
      );
    }
  });
});
