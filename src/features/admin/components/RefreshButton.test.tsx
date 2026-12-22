import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RefreshButton } from "./RefreshButton";

const router = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

describe("RefreshButton（集計の手動更新）", () => {
  it("AC7-9 押したときだけ最新の集計を取得し直す", async () => {
    render(<RefreshButton />);
    expect(router.refresh).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "更新" }));
    expect(router.refresh).toHaveBeenCalledTimes(1);
  });
});
