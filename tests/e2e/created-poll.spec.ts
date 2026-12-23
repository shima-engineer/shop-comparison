import { expect, test, type Page } from "@playwright/test";

// 作成回数の制限（同じ送信元から1時間に20件）をテストファイルごとに分ける。198.51.100.0/24 は文書用に予約されたアドレス
test.use({ extraHTTPHeaders: { "x-forwarded-for": "198.51.100.4" } });

// 固定データ（src/server/hotpepper/mockData.ts）の架空店舗で投票ページを作る
async function createPoll(page: Page) {
  await page.goto("/");
  await page.evaluate(() =>
    localStorage.setItem(
      "candidates",
      JSON.stringify({
        shopIds: ["MOCK000001", "MOCK000003", "MOCK000005"],
        updatedAt: Date.now(),
      }),
    ),
  );
  await page.goto("/new");
  await page.getByLabel(/タイトル/).fill("12/5 同期ごはん");
  await page.getByRole("button", { name: "投票ページを作る" }).click();
  await expect(
    page.getByRole("heading", { name: "投票ページができました" }),
  ).toBeVisible();
  return page.url();
}

test("AC5-1 作成完了画面に依頼文と幹事用URLが表示され、再読み込みしても作成完了画面のまま", async ({
  page,
}) => {
  const pollUrl = await createPoll(page);

  const invitation = page.getByLabel("投票の依頼文");
  await expect(invitation).toHaveValue(
    /^【12\/5 同期ごはん】お店の投票をお願いします\n候補は3店です。\n1\. 炭火焼 たけ.*\n2\. 和食 さくら.*\n3\. 焼肉 ひので.*\n▼投票はこちら（ログイン不要・1分で完了）\n/,
  );
  expect(await invitation.inputValue()).toContain(pollUrl);
  expect(await invitation.inputValue()).not.toContain("/admin/");

  const adminUrl = page.getByLabel("幹事用URL", { exact: true });
  await expect(adminUrl).toHaveValue(/\/admin\/[A-Za-z0-9_-]{43}$/);
  await expect(page.getByRole("link", { name: "LINEで送る" })).toHaveAttribute(
    "href",
    /^https:\/\/line\.me\/R\/share\?text=/,
  );

  await page.reload();
  await expect(
    page.getByRole("heading", { name: "投票ページができました" }),
  ).toBeVisible();
  await expect(page.getByLabel("幹事用URL", { exact: true })).toHaveValue(
    await adminUrl.inputValue(),
  );
});

test("作成したタブ以外で開いたとき・「管理ページへ進む」の後は、作成完了画面を表示しない", async ({
  page,
  context,
}) => {
  const pollUrl = await createPoll(page);
  const adminUrl = await page
    .getByLabel("幹事用URL", { exact: true })
    .inputValue();

  // 別のタブ（目印のない sessionStorage）で同じURLを開く。管理URLはページに含まれない
  const otherTab = await context.newPage();
  await otherTab.goto(pollUrl);
  await expect(
    otherTab.getByRole("heading", { name: "12/5 同期ごはん" }),
  ).toBeVisible();
  await expect(otherTab.getByText("受付中")).toBeVisible();
  await expect(
    otherTab.getByRole("heading", { name: "投票ページができました" }),
  ).toHaveCount(0);
  expect(await otherTab.content()).not.toContain(adminUrl);

  await page.getByRole("link", { name: "管理ページへ進む" }).click();
  await expect(page).toHaveURL(adminUrl);
  await page.goto(pollUrl);
  await expect(page.getByText("受付中")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "投票ページができました" }),
  ).toHaveCount(0);
});

test("作成後、候補の選択は破棄されている", async ({ page }) => {
  await createPoll(page);
  await page.goto("/");
  await expect(page.getByText("候補 0/5店")).toBeVisible();
});

test("SP9 トップ・参加者用URL・管理URLのLINEプレビューにサービス共通画像を使う", async ({
  page,
}) => {
  await createPoll(page);
  const pollUrl = page.url();
  const adminUrl = await page
    .getByLabel("幹事用URL", { exact: true })
    .inputValue();

  for (const url of ["/", pollUrl, adminUrl]) {
    await page.goto(url);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      /\/opengraph-image\.png/,
    );
  }
});
