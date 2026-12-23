import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RecentPolls } from "./RecentPolls";

const ADMIN_URL = `https://example.com/admin/${"a".repeat(43)}`;

describe("RecentPolls（SC-01 最近作った投票）", () => {
  it("タイトル・状態と管理画面へのリンクを表示する", () => {
    render(
      <RecentPolls
        polls={[
          { title: "12/5 同期ごはん", state: "open", adminUrl: ADMIN_URL },
          {
            title: "送別会",
            state: "closed",
            adminUrl: `https://example.com/admin/${"b".repeat(43)}`,
          },
          {
            title: "新年会",
            state: "decided",
            adminUrl: `https://example.com/admin/${"c".repeat(43)}`,
          },
        ]}
      />,
    );

    const section = screen.getByRole("region", { name: "最近作った投票" });
    const links = within(section).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual([
      "12/5 同期ごはん受付中›",
      "送別会締切›",
      "新年会決定済み›",
    ]);
    expect(links[0]).toHaveAttribute("href", ADMIN_URL);
  });

  it("この端末で作った投票ページがなければ何も表示しない", () => {
    const { container } = render(<RecentPolls polls={[]} />);

    expect(container).toBeEmptyDOMElement();
  });
});
