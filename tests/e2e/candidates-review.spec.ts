import { expect, test } from "@playwright/test";

test("候補がないまま開くと「候補が選ばれていません」が表示される", async ({
  page,
}) => {
  await page.goto("/new");
  await expect(page.getByText("候補が選ばれていません")).toBeVisible();
  await page.getByRole("link", { name: "お店を探す" }).click();
  await expect(page).toHaveURL("/");
});

test("AC3-4・AC3-5 候補を確認し、外すと検索結果側の選択も解除される", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "エリアを選ぶ（5つまで）" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("渋谷").click();
  await dialog.getByRole("button", { name: "決定" }).click();
  await page.getByRole("button", { name: "検索" }).click();

  const results = page.getByRole("region", { name: "検索結果" });
  const cards = results.getByRole("article");
  const firstName = (await cards.nth(0).getAttribute("aria-label")) ?? "";
  const secondName = (await cards.nth(1).getAttribute("aria-label")) ?? "";
  for (const name of [firstName, secondName]) {
    await results
      .getByRole("article", { name })
      .getByRole("button", { name: "候補に追加" })
      .click();
  }
  await page.getByRole("link", { name: "候補を確認する" }).click();

  await expect(page).toHaveURL("/new");
  await expect(
    page.getByRole("heading", { name: "候補のお店（2店）" }),
  ).toBeVisible();
  await expect(page.getByRole("article", { name: firstName })).toBeVisible();
  await expect(page.getByRole("article", { name: secondName })).toBeVisible();

  // 再読み込みしても復元される（AC3-4）
  await page.reload();
  await expect(page.getByRole("article", { name: secondName })).toBeVisible();

  // 外すと件数が減り、検索結果側の選択表示も解除される（AC3-5）
  await page
    .getByRole("article", { name: firstName })
    .getByRole("button", { name: "候補から外す" })
    .click();
  await expect(
    page.getByRole("heading", { name: "候補のお店（1店）" }),
  ).toBeVisible();
  await expect(page.getByText("候補を2店以上選んでください")).toBeVisible();

  await page.getByRole("link", { name: "← 検索に戻る" }).click();
  await expect(page.getByText("候補 1/5店")).toBeVisible();
  await expect(
    results
      .getByRole("article", { name: firstName })
      .getByRole("button", { name: "候補に追加" }),
  ).toBeVisible();
  await expect(
    results
      .getByRole("article", { name: secondName })
      .getByText("✓ 候補に追加済み"),
  ).toBeVisible();
});
