import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import type { MasterItem } from "@/lib/shop";
import { AreaPicker } from "./AreaPicker";

const areas: MasterItem[] = [
  "渋谷",
  "新宿",
  "恵比寿",
  "池袋",
  "銀座",
  "上野",
].map((name, index) => ({
  code: `A${index + 1}`,
  name,
}));

function ControlledPicker({
  onChange,
}: {
  onChange: (codes: string[]) => void;
}) {
  const [value, setValue] = useState<string[]>([]);
  return (
    <AreaPicker
      areas={areas}
      value={value}
      onChange={(codes) => {
        setValue(codes);
        onChange(codes);
      }}
    />
  );
}

async function openPicker() {
  await userEvent.click(
    screen.getByRole("button", { name: "エリアを選ぶ（5つまで）" }),
  );
  return screen.getByRole("dialog");
}

describe("AreaPicker（M-01）", () => {
  it("AC1-2b 複数のエリアを選んで「決定」すると反映される", async () => {
    const onChange = vi.fn();
    render(<ControlledPicker onChange={onChange} />);
    const dialog = await openPicker();

    await userEvent.click(within(dialog).getByLabelText("渋谷"));
    await userEvent.click(within(dialog).getByLabelText("新宿"));
    expect(dialog).toHaveTextContent("選択中 2/5");
    await userEvent.click(within(dialog).getByRole("button", { name: "決定" }));

    expect(onChange).toHaveBeenCalledWith(["A1", "A2"]);
    expect(
      screen.getByRole("button", { name: "渋谷・新宿" }),
    ).toBeInTheDocument();
  });

  it("AC1-2b 5つ選ぶと6つ目は選べず、上限を案内する", async () => {
    render(<ControlledPicker onChange={vi.fn()} />);
    const dialog = await openPicker();
    for (const name of ["渋谷", "新宿", "恵比寿", "池袋", "銀座"]) {
      await userEvent.click(within(dialog).getByLabelText(name));
    }

    expect(within(dialog).getByLabelText("上野")).toBeDisabled();
    expect(within(dialog).getByLabelText("渋谷")).toBeEnabled();
    expect(dialog).toHaveTextContent("エリアは5つまで選べます");
  });

  it("「決定」せずに閉じると選択の変更を破棄する", async () => {
    const onChange = vi.fn();
    render(<ControlledPicker onChange={onChange} />);
    const dialog = await openPicker();
    await userEvent.click(within(dialog).getByLabelText("渋谷"));
    await userEvent.keyboard("{Escape}");

    expect(onChange).not.toHaveBeenCalled();
    const reopened = await openPicker();
    expect(within(reopened).getByLabelText("渋谷")).not.toBeChecked();
  });

  it("「クリア」で下書きの選択をすべて外す", async () => {
    render(<ControlledPicker onChange={vi.fn()} />);
    const dialog = await openPicker();
    await userEvent.click(within(dialog).getByLabelText("渋谷"));
    await userEvent.click(
      within(dialog).getByRole("button", { name: "クリア" }),
    );
    expect(dialog).toHaveTextContent("選択中 0/5");
  });
});
