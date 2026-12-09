import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ShareTextBox } from "./ShareTextBox";

function renderBox() {
  render(<ShareTextBox label="投票の依頼文" initialText="【同期会】" />);
  return screen.getByLabelText("投票の依頼文");
}

function stubClipboard(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText },
    configurable: true,
  });
}

function stubExecCommand(result: boolean) {
  const execCommand = vi.fn(() => result);
  Object.defineProperty(document, "execCommand", {
    value: execCommand,
    configurable: true,
  });
  return execCommand;
}

describe("ShareTextBox（共有文の編集・LINEで送る・コピー）", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("AC5-3 編集した内容でLINEで送る・コピーする", async () => {
    const writeText = vi.fn(async () => {});
    stubClipboard(writeText);
    const textarea = renderBox();

    await userEvent.type(textarea, "12/5 19時〜");
    await userEvent.click(screen.getByRole("button", { name: "コピー" }));

    expect(writeText).toHaveBeenCalledWith("【同期会】12/5 19時〜");
    expect(screen.getByRole("status")).toHaveTextContent("コピーしました");
    expect(screen.getByRole("link", { name: "LINEで送る" })).toHaveAttribute(
      "href",
      `https://line.me/R/share?text=${encodeURIComponent("【同期会】12/5 19時〜")}`,
    );
  });

  it("クリップボードAPIが失敗したら、全選択してコピーする代替手段を使う", async () => {
    stubClipboard(async () => {
      throw new Error("denied");
    });
    const execCommand = stubExecCommand(true);
    renderBox();

    await userEvent.click(screen.getByRole("button", { name: "コピー" }));

    expect(execCommand).toHaveBeenCalledWith("copy");
    expect(screen.getByRole("status")).toHaveTextContent("コピーしました");
  });

  it("AC5-5 クリップボードAPIも代替手段も失敗したら、テキスト欄を全選択して長押しを案内する", async () => {
    stubClipboard(async () => {
      throw new Error("denied");
    });
    stubExecCommand(false);
    const textarea = renderBox();
    if (!(textarea instanceof HTMLTextAreaElement)) {
      throw new Error("テキスト欄がありません");
    }

    await userEvent.click(screen.getByRole("button", { name: "コピー" }));

    expect(screen.getByRole("status")).toHaveTextContent(
      "長押しでコピーしてください",
    );
    expect(textarea.selectionStart).toBe(0);
    expect(textarea.selectionEnd).toBe(textarea.value.length);
  });

  it("1,000文字まで入力できる", () => {
    expect(renderBox()).toHaveAttribute("maxLength", "1000");
  });
});
