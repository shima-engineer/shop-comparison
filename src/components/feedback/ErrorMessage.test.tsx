import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ErrorMessage } from "./ErrorMessage";

describe("ErrorMessage", () => {
  it("メッセージを表示し、「再試行」で処理を呼ぶ", async () => {
    const onRetry = vi.fn();
    render(
      <ErrorMessage
        message="お店の情報を取得できませんでした"
        onRetry={onRetry}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "お店の情報を取得できませんでした",
    );
    await userEvent.click(screen.getByRole("button", { name: "再試行" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("再試行の処理がなければボタンを表示しない", () => {
    render(<ErrorMessage message="問題が発生しました" />);
    expect(
      screen.queryByRole("button", { name: "再試行" }),
    ).not.toBeInTheDocument();
  });
});
