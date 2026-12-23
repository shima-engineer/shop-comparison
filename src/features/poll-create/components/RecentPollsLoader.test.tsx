import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RecentPollsLoader } from "./RecentPollsLoader";

const getRecentPolls = vi.hoisted(() => vi.fn());
vi.mock("../queries", () => ({ getRecentPolls }));

describe("RecentPollsLoader", () => {
  it("この端末で作った投票ページがなければ何も表示しない", async () => {
    getRecentPolls.mockResolvedValue([]);

    const { container } = render(await RecentPollsLoader());

    expect(container).toBeEmptyDOMElement();
  });

  it("投票ページがあれば「最近作った投票」を表示する", async () => {
    getRecentPolls.mockResolvedValue([
      {
        title: "12/5 同期ごはん",
        state: "open",
        adminPath: `/admin/${"a".repeat(43)}`,
      },
    ]);

    render(await RecentPollsLoader());

    expect(
      screen.getByRole("region", { name: "最近作った投票" }),
    ).toBeInTheDocument();
  });
});
