import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// 作成回数の制限（同じ送信元から1時間に20件）をテストファイルごとに分ける。198.51.100.0/24 は文書用に予約されたアドレス
test.use({ extraHTTPHeaders: { "x-forwarded-for": "198.51.100.6" } });

// WCAG 2.1 A・AA の自動検査で機械的に見つかる問題を防ぐ（requirements.md 8章）。キーボード操作・読み上げの確認は手作業で行う
async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(
    violations.map((v) => ({
      id: v.id,
      targets: v.nodes.map((node) => node.target.join(" ")),
    })),
  ).toEqual([]);
}

test("トップ・エリア選択・検索結果・候補確認", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "検索" })).toBeVisible();
  await expectNoViolations(page);

  await page.getByRole("button", { name: "エリアを選ぶ（5つまで）" }).click();
  const dialog = page.getByRole("dialog");
  await expectNoViolations(page);
  await dialog.getByLabel("渋谷").click();
  await dialog.getByRole("button", { name: "決定" }).click();

  await page.getByRole("button", { name: "検索" }).click();
  const results = page.getByRole("region", { name: "検索結果" });
  await expect(results.getByRole("article").first()).toBeVisible();
  await expectNoViolations(page);

  for (const name of ["炭火焼 たけ", "ダイニング 風"]) {
    await results
      .getByRole("article", { name })
      .getByRole("button", { name: "候補に追加" })
      .click();
  }
  await page.getByRole("link", { name: "候補を確認する" }).click();
  await expect(page.getByRole("article")).toHaveCount(2);
  await expectNoViolations(page);
});

test("作成完了・投票（入力エラー）・管理・確認ダイアログ", async ({
  page,
  browser,
}) => {
  await page.goto("/");
  await page.evaluate(() =>
    localStorage.setItem(
      "candidates",
      JSON.stringify({
        shopIds: ["MOCK000001", "MOCK000003"],
        updatedAt: Date.now(),
      }),
    ),
  );
  await page.goto("/new");
  await page.getByRole("button", { name: "投票ページを作る" }).click();
  await expect(
    page.getByRole("heading", { name: "投票ページができました" }),
  ).toBeVisible();
  await expectNoViolations(page);
  const pollUrl = page.url();
  const adminUrl = await page
    .getByLabel("幹事用URL", { exact: true })
    .inputValue();

  const context = await browser.newContext();
  const participant = await context.newPage();
  await participant.goto(pollUrl);
  await participant.getByRole("button", { name: "投票する" }).click();
  await expect(participant.getByRole("alert").first()).toBeVisible();
  await expectNoViolations(participant);
  await context.close();

  await page.goto(adminUrl);
  await expectNoViolations(page);

  await page.getByRole("button", { name: "受付を締め切る" }).click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await expectNoViolations(page);
});

test("サービス説明・404", async ({ page }) => {
  await page.goto("/about");
  await expectNoViolations(page);
  await page.goto("/no-such-page");
  await expectNoViolations(page);
});
