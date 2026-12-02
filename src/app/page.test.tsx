import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HomePage from "./page";

describe("HomePage", () => {
  it("サービス名の見出しを表示する", () => {
    render(<HomePage />);
    expect(
      screen.getByRole("heading", { name: "お店決め（仮称）" }),
    ).toBeInTheDocument();
  });
});
