import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SiteFooter } from "./SiteFooter";

describe("SiteFooter", () => {
  it("AC9-3 ご利用案内で指定されたテキスト形式のクレジットを改変せずに表示する", () => {
    const { container } = render(<SiteFooter />);
    expect(container.innerHTML).toContain(
      'Powered by <a href="http://webservice.recruit.co.jp/">ホットペッパーグルメ Webサービス</a>',
    );
  });

  it("AC9-6 「このサービスについて」へのリンクがある", () => {
    render(<SiteFooter />);
    expect(
      screen.getByRole("link", { name: "このサービスについて" }),
    ).toHaveAttribute("href", "/about");
  });
});
