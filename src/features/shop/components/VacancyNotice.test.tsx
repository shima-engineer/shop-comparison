import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { VacancyNotice } from "./VacancyNotice";

describe("VacancyNotice", () => {
  it("AC2-3 一覧の上部では「空席・予約はすべて未確認です」を表示する", () => {
    render(<VacancyNotice scope="list" />);
    expect(
      screen.getByText("空席・予約はすべて未確認です。お店にご確認ください"),
    ).toBeInTheDocument();
  });

  it("AC2-3 決定店などのカードでは「空席・予約: 未確認」を表示する", () => {
    render(<VacancyNotice scope="shop" />);
    expect(
      screen.getByText("空席・予約: 未確認（お店にご確認ください）"),
    ).toBeInTheDocument();
  });
});
