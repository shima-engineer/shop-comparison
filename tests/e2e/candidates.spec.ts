import { expect, test, type Page } from "@playwright/test";

async function search(page: Page, areas: string[]) {
  await page.getByRole("button", { name: "エリアを選ぶ（5つまで）" }).click();
  const dialog = page.getByRole("dialog");
  for (const area of areas) {
    await dialog.getByLabel(area).click();
  }
  await dialog.getByRole("button", { name: "決定" }).click();
  await page.getByRole("button", { name: "検索" }).click();
  await expect(
    page.getByRole("region", { name: "検索結果" }).getByRole("article").first(),
  ).toBeVisible();
}

test("AC3-1・AC3-3・AC3-4 候補を選び、再検索・再読み込みしても選択が残る", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByText("候補 0/5店")).toBeVisible();

  await search(page, ["渋谷"]);
  const results = page.getByRole("region", { name: "検索結果" });
  const firstCard = results.getByRole("article").first();
  const firstName = await firstCard.getAttribute("aria-label");
  await firstCard.getByRole("button", { name: "候補に追加" }).click();

  await expect(page.getByText("候補 1/5店")).toBeVisible();
  await expect(page.getByText("あと1店選んでください")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "候補を確認する" }),
  ).toBeDisabled();

  // 条件を変えて再検索しても、選択は残る（AC3-3）
  await page.getByRole("button", { name: "条件を変更" }).click();
  await page.getByRole("button", { name: "渋谷" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("新宿").click();
  await dialog.getByRole("button", { name: "決定" }).click();
  await page.getByRole("button", { name: "検索" }).click();
  await expect(page.getByText("渋谷・新宿")).toBeVisible();
  await expect(page.getByText("候補 1/5店")).toBeVisible();
  await expect(
    results
      .getByRole("article", { name: firstName ?? "" })
      .getByText("✓ 候補に追加済み"),
  ).toBeVisible();

  await results
    .getByRole("article")
    .filter({ has: page.getByRole("button", { name: "候補に追加" }) })
    .first()
    .getByRole("button", { name: "候補に追加" })
    .click();
  await expect(page.getByText("候補 2/5店")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "候補を確認する" }),
  ).toHaveAttribute("href", "/new");

  // 再読み込みしても復元される（AC3-4）
  await page.reload();
  await expect(page.getByText("候補 2/5店")).toBeVisible();
  await expect(
    results
      .getByRole("article", { name: firstName ?? "" })
      .getByText("✓ 候補に追加済み"),
  ).toBeVisible();
});

test("AC3-2 5店選ぶと、6店目の「候補に追加」が無効になる", async ({ page }) => {
  await page.goto("/");
  // 6店以上ヒットする条件（固定データ）で検索する
  await search(page, ["渋谷", "新宿"]);
  const results = page.getByRole("region", { name: "検索結果" });
  const addButtons = results.getByRole("button", { name: "候補に追加" });
  for (let i = 0; i < 5; i++) {
    await addButtons.first().click();
  }

  await expect(page.getByText("候補 5/5店")).toBeVisible();
  await expect(addButtons.first()).toBeDisabled();
  await expect(results.getByText("候補は5店までです").first()).toBeVisible();
});
