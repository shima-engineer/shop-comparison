import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { markPollCreated } from "../hooks/useCreatedPollMarker";
import { AdminUrlSection } from "./AdminUrlSection";

const getAdminUrl = vi.hoisted(() => vi.fn());
vi.mock("../actions", () => ({ getAdminUrl }));

const POLL_ID = "poll-id-0000000000000a";
const ADMIN_URL = "https://example.com/admin/admin-token";

describe("AdminUrlSection（SC-03 幹事用URLの保存）", () => {
  beforeEach(() => {
    getAdminUrl.mockReset();
    sessionStorage.clear();
  });

  it("幹事用URLを表示し、「LINEで自分に送る」は他の人に送らない旨の本文にする", async () => {
    getAdminUrl.mockResolvedValue({ ok: true, data: { adminUrl: ADMIN_URL } });
    render(<AdminUrlSection pollId={POLL_ID} title="同期会" />);

    expect(await screen.findByLabelText("幹事用URL")).toHaveValue(ADMIN_URL);
    expect(getAdminUrl).toHaveBeenCalledWith(POLL_ID);
    expect(
      screen.getByText(
        "このURLを知っている人は締切・決定ができます。グループには送らないでください。",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/なくすと復旧できません/)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "LINEで自分に送る" }),
    ).toHaveAttribute(
      "href",
      `https://line.me/R/share?text=${encodeURIComponent(
        `【幹事用・他の人に送らないでください】同期会\n${ADMIN_URL}`,
      )}`,
    );
  });

  it("「管理ページへ進む」を押すと作成完了の目印を消す", async () => {
    getAdminUrl.mockResolvedValue({ ok: true, data: { adminUrl: ADMIN_URL } });
    markPollCreated(POLL_ID);
    render(<AdminUrlSection pollId={POLL_ID} title="同期会" />);

    const link = await screen.findByRole("link", { name: "管理ページへ進む" });
    expect(link).toHaveAttribute("href", ADMIN_URL);
    await userEvent.click(link);

    expect(sessionStorage.getItem("created-poll")).toBeNull();
  });

  it("取得できなければエラーと再試行を表示し、再試行で取得し直す", async () => {
    getAdminUrl.mockResolvedValueOnce({
      ok: false,
      error: { code: "NOT_FOUND", message: "幹事用URLを取得できませんでした" },
    });
    render(<AdminUrlSection pollId={POLL_ID} title="同期会" />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "幹事用URLを取得できませんでした",
    );
    expect(
      screen.queryByRole("link", { name: "管理ページへ進む" }),
    ).not.toBeInTheDocument();

    getAdminUrl.mockResolvedValueOnce({
      ok: true,
      data: { adminUrl: ADMIN_URL },
    });
    await userEvent.click(screen.getByRole("button", { name: "再試行" }));

    expect(await screen.findByLabelText("幹事用URL")).toHaveValue(ADMIN_URL);
  });

  it("通信できなければ通信エラーを表示する", async () => {
    getAdminUrl.mockRejectedValue(new TypeError("Failed to fetch"));
    render(<AdminUrlSection pollId={POLL_ID} title="同期会" />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "通信できませんでした。電波の良い場所で再試行してください",
    );
  });
});
