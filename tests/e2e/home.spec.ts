import { expect, test } from "@playwright/test";

test("トップページに検索条件が表示され、エリアを選べる", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByText(
      "条件を選んで候補を選ぶだけで、LINEで送れる投票ページが作れます",
    ),
  ).toBeVisible();

  await page.getByRole("button", { name: "エリアを選ぶ（5つまで）" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("エリアを選ぶ")).toBeVisible();
  await dialog.getByLabel("渋谷").click();
  await dialog.getByRole("button", { name: "決定" }).click();

  await expect(page.getByRole("button", { name: "渋谷" })).toBeVisible();
});

test("AC1-1 エリア未選択で検索するとエラーが表示される", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "検索" }).click();
  await expect(page.getByText("エリアを選択してください")).toBeVisible();
});
