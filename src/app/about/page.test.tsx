import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import AboutPage from "./page";

describe("AboutPage（SC-06）", () => {
  it("AC9-6 SP9の①〜⑤を記載している", () => {
    render(<AboutPage />);
    const text = document.body.textContent ?? "";
    expect(text).toContain("ホットペッパーグルメの掲載情報");
    expect(text).toContain("空席・予約の可否は保証しません");
    expect(text).toContain("作成から90日で削除");
    expect(text).toContain("ニックネームと回答内容のみ");
    expect(text).toContain("幹事を含め誰にも表示されません");
    expect(text).toContain("運営者はサーバー上で参照し得ます");
    expect(text).toContain("なくすと復旧できません");
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(5);
    expect(screen.getByRole("link", { name: "トップへ" })).toHaveAttribute(
      "href",
      "/",
    );
  });
});
