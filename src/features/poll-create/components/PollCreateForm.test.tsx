import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ActionResult } from "@/lib/actionResult";
import { PollCreateForm } from "./PollCreateForm";

const createPoll = vi.hoisted(() => vi.fn());
const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("../actions", () => ({ createPoll }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const created: ActionResult<{ pollId: string }> = {
  ok: true,
  data: { pollId: "poll-id-0000000000000a" },
};

function renderForm(shopIds = ["A1", "A2"]) {
  render(<PollCreateForm shopIds={shopIds} />);
}

const createButton = () =>
  screen.getByRole("button", { name: "投票ページを作る" });

describe("PollCreateForm（SC-02 投票ページの設定・作成）", () => {
  beforeEach(() => {
    createPoll.mockReset();
    router.replace.mockReset();
    sessionStorage.clear();
  });

  it("入力した設定と候補を送り、成功したら作成完了の目印を残して参加者用URLへ履歴を置き換えて移動する", async () => {
    createPoll.mockResolvedValue(created);
    renderForm(["B1", "A1"]);

    await userEvent.type(screen.getByLabelText(/タイトル/), "12/5 同期ごはん");
    await userEvent.type(screen.getByLabelText(/参加予定人数/), "6");
    await userEvent.click(createButton());

    expect(createPoll).toHaveBeenCalledWith({
      title: "12/5 同期ごはん",
      expectedParticipants: "6",
      shopIds: ["B1", "A1"],
    });
    expect(sessionStorage.getItem("created-poll")).toBe(
      "poll-id-0000000000000a",
    );
    expect(router.replace).toHaveBeenCalledWith("/p/poll-id-0000000000000a");
    // 作成完了画面へ移るまで、再度押せない
    expect(screen.getByRole("button", { name: "作成中…" })).toBeDisabled();
  });

  it("AC4-1 タイトル・人数は未入力のまま作成できる", async () => {
    createPoll.mockResolvedValue(created);
    renderForm();
    await userEvent.click(createButton());

    expect(createPoll).toHaveBeenCalledWith({
      title: "",
      expectedParticipants: "",
      shopIds: ["A1", "A2"],
    });
  });

  it.each(["1", "31", "2.5"])(
    "AC4-2 参加予定人数「%s」は作成せずにエラーを表示する",
    async (value) => {
      renderForm();
      await userEvent.type(screen.getByLabelText(/参加予定人数/), value);
      await userEvent.click(createButton());

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "2〜30人で入力してください",
      );
      expect(createPoll).not.toHaveBeenCalled();
    },
  );

  it("タイトルは30文字で入力が止まる", async () => {
    renderForm();
    const title = screen.getByLabelText(/タイトル/);
    await userEvent.type(title, "あ".repeat(31));
    expect(title).toHaveValue("あ".repeat(30));
  });

  it("候補が2店未満のときは作成ボタンを押せない", () => {
    renderForm(["A1"]);
    expect(createButton()).toBeDisabled();
  });

  it("AC4-6 作成中に連打しても、作成は1回だけ実行される", async () => {
    let resolve: (value: ActionResult<{ pollId: string }>) => void = () => {};
    createPoll.mockReturnValue(
      new Promise((r) => {
        resolve = r;
      }),
    );
    renderForm();

    const button = createButton();
    fireEvent.click(button);
    fireEvent.click(button);
    fireEvent.click(button);

    expect(
      await screen.findByRole("button", { name: "作成中…" }),
    ).toBeDisabled();
    resolve(created);
    await vi.waitFor(() => expect(router.replace).toHaveBeenCalled());
    expect(createPoll).toHaveBeenCalledTimes(1);
  });

  it("作成に失敗したらエラーと再試行を表示し、入力を保持したまま再試行できる", async () => {
    createPoll.mockResolvedValueOnce({
      ok: false,
      error: {
        code: "EXTERNAL_API",
        message: "投票ページを作成できませんでした",
      },
    });
    renderForm();
    await userEvent.type(screen.getByLabelText(/タイトル/), "同期会");
    await userEvent.click(createButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "投票ページを作成できませんでした",
    );
    expect(sessionStorage.getItem("created-poll")).toBeNull();
    expect(screen.getByLabelText(/タイトル/)).toHaveValue("同期会");

    createPoll.mockResolvedValueOnce(created);
    await userEvent.click(screen.getByRole("button", { name: "再試行" }));

    expect(createPoll).toHaveBeenLastCalledWith({
      title: "同期会",
      expectedParticipants: "",
      shopIds: ["A1", "A2"],
    });
    expect(router.replace).toHaveBeenCalledWith("/p/poll-id-0000000000000a");
  });

  it("サーバーの項目別エラーを該当の入力欄に表示する", async () => {
    createPoll.mockResolvedValue({
      ok: false,
      error: {
        code: "VALIDATION",
        message: "入力内容を確認してください",
        fieldErrors: { expectedParticipants: ["2〜30人で入力してください"] },
      },
    });
    renderForm();
    await userEvent.click(createButton());

    expect(
      await screen.findByText("2〜30人で入力してください"),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/参加予定人数/)).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("Server Action を呼べない場合は通信エラーを表示する", async () => {
    createPoll.mockRejectedValue(new TypeError("Failed to fetch"));
    renderForm();
    await userEvent.click(createButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "通信できませんでした。電波の良い場所で再試行してください",
    );
  });
});
