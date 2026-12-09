import { expect, test, type Page } from "@playwright/test";

async function chooseAreas(page: Page, names: string[]) {
  await page.getByRole("button", { name: "エリアを選ぶ（5つまで）" }).click();
  const dialog = page.getByRole("dialog");
  for (const name of names) {
    await dialog.getByLabel(name).click();
  }
  await dialog.getByRole("button", { name: "決定" }).click();
}

test("AC1-2b・AC1-7 複数エリアで検索し、並び替えて、別の画面から戻ると条件と結果が復元される", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByText("エリアを選んで検索してください")).toBeVisible();

  await chooseAreas(page, ["渋谷", "新宿"]);
  await page.getByLabel("禁煙席あり").click();
  await page.getByRole("button", { name: "検索" }).click();

  const results = page.getByRole("region", { name: "検索結果" });
  await expect(results.getByText(/^条件に合うお店: \d+件$/)).toBeVisible();
  await expect(results.getByRole("article").first()).toBeVisible();
  await expect(page.getByText("渋谷・新宿／禁煙席あり")).toBeVisible();
  await expect(page.getByRole("button", { name: "検索" })).toBeHidden();

  await page.getByLabel("並び順").selectOption("capacity");
  const firstShop = await results
    .getByRole("article")
    .first()
    .getAttribute("aria-label");

  await page.getByRole("link", { name: "このサービスについて" }).click();
  await expect(page).toHaveURL("/about");
  await page.goBack();

  await expect(page.getByText("渋谷・新宿／禁煙席あり")).toBeVisible();
  await expect(page.getByLabel("並び順")).toHaveValue("capacity");
  await expect(results.getByRole("article").first()).toHaveAttribute(
    "aria-label",
    firstShop ?? "",
  );
});

test("AC1-4 0件のとき、空状態のメッセージが表示され、条件が残っている", async ({
  page,
}) => {
  await page.goto("/");
  await chooseAreas(page, ["渋谷"]);
  await page.getByLabel("キーワード").fill("該当しない架空のキーワード");
  await page.getByRole("button", { name: "検索" }).click();

  await expect(
    page.getByText(
      "条件に合うお店が見つかりませんでした。こだわり条件やキーワードを減らしてみてください",
    ),
  ).toBeVisible();
  await expect(page.getByLabel("キーワード")).toHaveValue(
    "該当しない架空のキーワード",
  );
  await expect(page.getByRole("button", { name: "渋谷" })).toBeVisible();
});
