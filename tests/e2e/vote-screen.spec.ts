import { expect, test, type Page } from "@playwright/test";

// 作成回数の制限（同じ送信元から1時間に20件）をテストファイルごとに分ける。198.51.100.0/24 は文書用に予約されたアドレス
test.use({ extraHTTPHeaders: { "x-forwarded-for": "198.51.100.5" } });

// 固定データ（src/server/hotpepper/mockData.ts）の架空店舗で投票ページを作り、参加者用URLを返す
async function createPollUrl(page: Page) {
  await page.goto("/");
  await page.evaluate(() =>
    localStorage.setItem(
      "candidates",
      JSON.stringify({
        shopIds: ["MOCK000005", "MOCK000001", "MOCK000003"],
        updatedAt: Date.now(),
      }),
    ),
  );
  await page.goto("/new");
  await page.getByLabel(/タイトル/).fill("12/5 同期ごはん");
  await page.getByLabel(/参加予定人数/).fill("6");
  await page.getByRole("button", { name: "投票ページを作る" }).click();
  await expect(
    page.getByRole("heading", { name: "投票ページができました" }),
  ).toBeVisible();
  return page.url();
}

test("参加者がLINEのリンクから開くと、受付中の投票画面に候補が作成時の順で表示される", async ({
  page,
  browser,
}) => {
  const pollUrl = await createPollUrl(page);

  // 参加者の端末（Cookie・sessionStorage なし）
  const participant = await browser.newContext();
  const participantPage = await participant.newPage();
  await participantPage.goto(pollUrl);

  await expect(
    participantPage.getByRole("heading", { name: "12/5 同期ごはん" }),
  ).toBeVisible();
  await expect(participantPage.getByText("受付中")).toBeVisible();
  await expect(participantPage.getByText("回答 0/6人")).toBeVisible();
  await expect(
    participantPage
      .getByRole("article")
      .evaluateAll((cards) =>
        cards.map((card) => card.getAttribute("aria-label")),
      ),
  ).resolves.toEqual(["焼肉 ひので", "炭火焼 たけ", "和食 さくら"]);
  await participant.close();
});

test("AC9-4 参加者用URLのHTMLにOGPとnoindexが設定され、管理URLの文字列が含まれない", async ({
  page,
  context,
}) => {
  const pollUrl = await createPollUrl(page);
  const adminUrl = await page
    .getByLabel("幹事用URL", { exact: true })
    .inputValue();
  const adminToken = adminUrl.split("/admin/")[1] ?? "";
  expect(adminToken).toHaveLength(43);

  // 幹事の端末（管理トークンのCookieあり）から取得しても、HTMLに管理URLは含まれない
  const response = await context.request.get(pollUrl);
  const html = await response.text();

  expect(response.headers()["x-robots-tag"]).toBe("noindex, nofollow");
  expect(html).toContain('<meta name="robots" content="noindex, nofollow"/>');
  expect(html).toContain(
    '<meta property="og:title" content="12/5 同期ごはん｜お店の投票"/>',
  );
  expect(html).toContain(
    '<meta property="og:description" content="候補3店から行きたいお店を選んでください（ログイン不要）"/>',
  );
  expect(html).toContain("<title>12/5 同期ごはん｜お店の投票</title>");
  expect(html).not.toContain(adminToken);
  expect(html).not.toContain("/admin/");
});

test("AC9-2 存在しない・形式が違う投票IDは「ページが見つかりません」", async ({
  page,
}) => {
  for (const path of ["/p/AAAAAAAAAAAAAAAAAAAAAA", "/p/short"]) {
    await page.goto(path);
    await expect(
      page.getByRole("heading", { name: "ページが見つかりません" }),
    ).toBeVisible();
  }
});
