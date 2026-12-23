import { expect, test, type Browser, type Page } from "@playwright/test";

// 作成回数の制限（同じ送信元から1時間に20件）をテストファイルごとに分ける。198.51.100.0/24 は文書用に予約されたアドレス
test.use({ extraHTTPHeaders: { "x-forwarded-for": "198.51.100.2" } });

// 固定データ（src/server/hotpepper/mockData.ts）の架空店舗で投票ページを作り、参加者用URLと管理URLを返す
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
  await page.getByLabel(/参加予定人数/).fill("6");
  await page.getByRole("button", { name: "投票ページを作る" }).click();
  await expect(
    page.getByRole("heading", { name: "投票ページができました" }),
  ).toBeVisible();
  const adminUrl = page.getByLabel("幹事用URL", { exact: true });
  await expect(adminUrl).toHaveValue(/\/admin\/[A-Za-z0-9_-]{43}$/);
  return { pollUrl: page.url(), adminUrl: await adminUrl.inputValue() };
}

// 参加者は別の端末（Cookie・保存領域なし）で投票する
async function voteAs(
  browser: Browser,
  pollUrl: string,
  shopName: string,
  timeBand: string,
  nickname: string,
) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(pollUrl);
  await page.getByLabel(timeBand, { exact: true }).check();
  await page
    .getByRole("article", { name: shopName })
    .getByLabel("このお店に投票")
    .check();
  await page.getByLabel("③ ニックネーム").fill(nickname);
  await page.getByRole("button", { name: "投票する" }).click();
  await expect(page.getByRole("status")).toHaveText("投票しました");
  await context.close();
}

test("幹事が管理URLを開くと、回答0件の案内と共有欄が表示され、参加者用URLの依頼文に管理URLは含まれない", async ({
  page,
}) => {
  const { pollUrl, adminUrl } = await createPoll(page);

  await page.goto(adminUrl);

  await expect(
    page.getByText("幹事用ページ（他の人に送らないでください）"),
  ).toBeVisible();
  await expect(page.getByText("回答 0/6人")).toBeVisible();
  await expect(
    page.getByText("まだ回答がありません。参加者用URLを共有しましょう"),
  ).toBeVisible();
  const invitation = page.getByLabel("投票の依頼文");
  expect(await invitation.inputValue()).toContain(pollUrl);
  expect(await invitation.inputValue()).not.toContain("/admin/");
  await expect(
    page.getByRole("link", { name: "自分も投票する ›" }),
  ).toHaveAttribute("href", new URL(pollUrl).pathname);
});

test("AC7-5・AC7-9 開いたままの管理画面は参加者が投票しても変わらず、「更新」で票数・時間帯・名前が反映され、各人の選択内容は通信に含まれない", async ({
  page,
  browser,
}) => {
  const { pollUrl, adminUrl } = await createPoll(page);
  await voteAs(browser, pollUrl, "焼肉 ひので", "昼しか行けない", "ゆう");
  await page.goto(adminUrl);
  await expect(page.getByText("回答 1/6人")).toBeVisible();

  await voteAs(browser, pollUrl, "和食 さくら", "夜しか行けない", "たろう");
  await expect(page.getByText("回答 1/6人")).toBeVisible();

  const responses: string[] = [];
  page.on("response", async (response) => {
    responses.push(await response.text().catch(() => ""));
  });
  await page.getByRole("button", { name: "更新" }).click();

  await expect(page.getByText("回答 2/6人")).toBeVisible();
  await expect(
    page.getByText(
      "昼しか行けない人と夜しか行けない人がいます。どちらかの時間帯では全員がそろいません",
    ),
  ).toBeVisible();
  const yakiniku = page
    .getByRole("region", { name: "お店ごとの集計（票数順）" })
    .getByRole("article", { name: "焼肉 ひので" });
  await expect(yakiniku).toContainText("1票");
  await expect(yakiniku).toContainText("同票");
  await expect(yakiniku).toContainText("昼しか行けない1人が参加できない可能性");
  await expect(
    page.getByRole("region", { name: "回答した人（名前のみ）" }),
  ).toContainText("たろう、ゆう（五十音順）");

  // 名前は回答者一覧に1回だけ現れ、店舗・時間帯と組にしたデータは送られない
  const body = responses.join("\n");
  expect(body).not.toMatch(/"nickname"/);
  expect(body).not.toMatch(/"timeBand"\s*:\s*"LUNCH_ONLY"/);
});

test("管理トークンが一致しない・形式が違う管理URLは「ページが見つかりません」", async ({
  page,
}) => {
  await page.goto(`/admin/${"A".repeat(43)}`);
  await expect(
    page.getByText("このページは存在しないか、期限が切れています"),
  ).toBeVisible();

  await page.goto("/admin/short");
  await expect(
    page.getByText("このページは存在しないか、期限が切れています"),
  ).toBeVisible();
});

test("AC7-6・AC7-7 幹事が締め切ると参加者は投票できず、再開すると投票でき、決定・決め直しすると参加者用URLに決定店が表示される", async ({
  page,
  browser,
}) => {
  const { pollUrl, adminUrl } = await createPoll(page);
  await page.goto(adminUrl);

  await page.getByRole("button", { name: "受付を締め切る" }).click();
  await expect(
    page.getByRole("alertdialog", { name: "受付を締め切りますか？" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "締め切る" }).click();
  await expect(page.getByText("受付を締め切りました")).toBeVisible();
  await expect(page.getByText("締切", { exact: true })).toBeVisible();

  const participant = await browser.newContext();
  const participantPage = await participant.newPage();
  await participantPage.goto(pollUrl);
  await expect(
    participantPage.getByText("受付は締め切られました"),
  ).toBeVisible();
  await expect(
    participantPage.getByRole("button", { name: "投票する" }),
  ).toHaveCount(0);

  await page.getByRole("button", { name: "受付を再開する" }).click();
  await page.getByRole("button", { name: "再開する" }).click();
  await expect(page.getByText("受付を再開しました")).toBeVisible();
  await participant.close();
  await voteAs(browser, pollUrl, "焼肉 ひので", "夜がいい", "ゆう");

  await page.getByRole("button", { name: "更新" }).click();
  const tally = page.getByRole("region", { name: "お店ごとの集計（票数順）" });
  await tally
    .getByRole("article", { name: "焼肉 ひので" })
    .getByRole("button", { name: "このお店に決定" })
    .click();
  await expect(
    page.getByRole("alertdialog", { name: "焼肉 ひのでに決定しますか？" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "決定する" }).click();
  await expect(page.getByText("焼肉 ひのでに決定しました")).toBeVisible();
  await expect(page.getByText("決定済み")).toBeVisible();

  // AC8-1・AC5-6 決定店のカード・「予約する」欄・決定告知文
  const decision = page.getByRole("region", { name: "このお店に決定しました" });
  await expect(
    decision.getByRole("article", { name: "焼肉 ひので" }),
  ).toBeVisible();
  const reservation = decision.getByRole("region", { name: "予約する" });
  await expect(
    reservation.getByRole("link", { name: /ホットペッパーで予約・詳細を見る/ }),
  ).toHaveAttribute("href", "https://example.com/mock-shops/MOCK000005");
  await expect(
    reservation.getByText("空席・予約: 未確認（お店にご確認ください）"),
  ).toBeVisible();
  await expect(decision.getByLabel("決定の告知文")).toHaveValue(
    /焼肉 ひので[\s\S]*https:\/\/example\.com\/mock-shops\/MOCK000005/,
  );

  await tally
    .getByRole("article", { name: "和食 さくら" })
    .getByRole("button", { name: "この店に決め直す" })
    .click();
  await page.getByRole("button", { name: "決定する" }).click();
  await expect(page.getByText("和食 さくらに決定しました")).toBeVisible();
  // 再読み込みせずに、決め直しの結果が告知文へ反映されることを確認する
  await expect(decision.getByLabel("決定の告知文")).toHaveValue(
    /和食 さくら[\s\S]*https:\/\/example\.com\/mock-shops\/MOCK000003/,
  );

  const after = await browser.newContext();
  const afterPage = await after.newPage();
  await afterPage.goto(pollUrl);
  const decided = afterPage.getByRole("region", {
    name: "このお店に決まりました",
  });
  await expect(decided.getByRole("article")).toHaveCount(1);
  await expect(
    decided.getByRole("article", { name: "和食 さくら" }),
  ).toBeVisible();
  // AC8-3 参加者用URLには「予約する」欄を出さない
  await expect(afterPage.getByRole("region", { name: "予約する" })).toHaveCount(
    0,
  );
  await after.close();
});

test("SP4 作成した端末のトップに「最近作った投票」が表示され、管理画面を開ける。他の端末には表示されない", async ({
  page,
  browser,
}) => {
  const { adminUrl } = await createPoll(page);

  await page.goto("/");
  const recent = page.getByRole("region", { name: "最近作った投票" });
  const link = recent.getByRole("link", { name: /12\/5 同期ごはん/ });
  await expect(link).toContainText("受付中");
  await link.click();
  await expect(page).toHaveURL(adminUrl);
  await expect(
    page.getByText("幹事用ページ（他の人に送らないでください）"),
  ).toBeVisible();

  const other = await browser.newContext();
  const otherPage = await other.newPage();
  await otherPage.goto("/");
  await expect(
    otherPage.getByRole("heading", { name: "お店を探す" }),
  ).toBeAttached();
  await expect(
    otherPage.getByRole("region", { name: "最近作った投票" }),
  ).toHaveCount(0);
  await other.close();
});
