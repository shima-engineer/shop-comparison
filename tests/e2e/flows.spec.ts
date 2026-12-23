import { expect, test, type Browser, type Page } from "@playwright/test";

// 作成回数の制限（同じ送信元から1時間に20件）をテストファイルごとに分ける。198.51.100.0/24 は文書用に予約されたアドレス
test.use({ extraHTTPHeaders: { "x-forwarded-for": "198.51.100.1" } });

const SHOPS = ["炭火焼 たけ", "ダイニング 風", "焼肉 ひので"];

// トップで検索し、候補を選んで投票ページを作る（ブラウザ保存を直接書き換えず、画面の操作だけで進める）
async function createPollFromSearch(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "エリアを選ぶ（5つまで）" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("渋谷").click();
  await dialog.getByRole("button", { name: "決定" }).click();
  await page.getByRole("button", { name: "検索" }).click();

  const results = page.getByRole("region", { name: "検索結果" });
  for (const shop of SHOPS) {
    await results
      .getByRole("article", { name: shop })
      .getByRole("button", { name: "候補に追加" })
      .click();
  }
  await expect(page.getByText("候補 3/5店")).toBeVisible();
  await page.getByRole("link", { name: "候補を確認する" }).click();

  await expect(page.getByRole("article")).toHaveCount(3);
  await page.getByLabel(/タイトル/).fill("12/5 同期ごはん");
  await page.getByLabel(/参加予定人数/).fill("2");
  await page.getByRole("button", { name: "投票ページを作る" }).click();

  await expect(
    page.getByRole("heading", { name: "投票ページができました" }),
  ).toBeVisible();
  await expect(page.getByLabel("投票の依頼文")).toHaveValue(
    /炭火焼 たけ[\s\S]*ダイニング 風[\s\S]*焼肉 ひので/,
  );
  const adminUrl = await page
    .getByLabel("幹事用URL", { exact: true })
    .inputValue();
  return { pollUrl: page.url(), adminUrl };
}

// 参加者は別の端末（Cookie・保存領域なし）で開く
async function openAsParticipant(browser: Browser, pollUrl: string) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(pollUrl);
  return { context, page };
}

async function vote(
  page: Page,
  shop: string,
  timeBand: string,
  nickname: string,
) {
  await page.getByLabel(timeBand, { exact: true }).check();
  await page
    .getByRole("article", { name: shop })
    .getByLabel("このお店に投票")
    .check();
  await page.getByLabel("③ ニックネーム").fill(nickname);
  await page.getByRole("button", { name: "投票する" }).click();
  await expect(page.getByRole("status")).toHaveText("投票しました");
}

test("幹事の流れ: 検索→候補選択→作成→共有文→管理→締切→決定", async ({
  page,
  browser,
}) => {
  const { pollUrl, adminUrl } = await createPollFromSearch(page);

  for (const [shop, nickname] of [
    ["焼肉 ひので", "たろう"],
    ["焼肉 ひので", "はなこ"],
  ]) {
    const participant = await openAsParticipant(browser, pollUrl);
    await vote(participant.page, shop ?? "", "どちらでもいい", nickname ?? "");
    await participant.context.close();
  }

  await page.goto(adminUrl);
  await page.getByRole("button", { name: "更新" }).click();
  await page.waitForTimeout(1000);
  await expect(page.getByText("回答 2/2人")).toBeVisible();

  await page.getByRole("button", { name: "受付を締め切る" }).click();
  await page.getByRole("button", { name: "締め切る" }).click();
  await expect(page.getByText("受付を締め切りました")).toBeVisible();

  await page
    .getByRole("region", { name: "お店ごとの集計（票数順）" })
    .getByRole("article", { name: "焼肉 ひので" })
    .getByRole("button", { name: "このお店に決定" })
    .click();
  await page.getByRole("button", { name: "決定する" }).click();

  const decision = page.getByRole("region", { name: "このお店に決定しました" });
  await expect(
    decision.getByRole("article", { name: "焼肉 ひので" }),
  ).toBeVisible();
  await expect(decision.getByLabel("決定の告知文")).toHaveValue(/焼肉 ひので/);
  await expect(
    decision.getByRole("region", { name: "予約する" }),
  ).toBeVisible();
});

test("参加者の流れ: 投票→変更→締切後→決定後", async ({ page, browser }) => {
  const { pollUrl, adminUrl } = await createPollFromSearch(page);
  const { context, page: participant } = await openAsParticipant(
    browser,
    pollUrl,
  );

  await vote(participant, "炭火焼 たけ", "夜がいい", "たろう");
  await participant.reload();
  await participant.getByRole("button", { name: "変更する" }).click();
  await participant
    .getByRole("article", { name: "ダイニング 風" })
    .getByLabel("このお店に投票")
    .check();
  await participant.getByRole("button", { name: "投票する" }).click();
  await expect(
    participant.getByRole("region", { name: "自分の回答" }),
  ).toHaveText(/投票済み: ダイニング 風／夜がいい（たろう）/);

  await page.goto(adminUrl);
  await page.getByRole("button", { name: "受付を締め切る" }).click();
  await page.getByRole("button", { name: "締め切る" }).click();
  await expect(page.getByText("受付を締め切りました")).toBeVisible();

  await participant.reload();
  await expect(participant.getByText("受付は締め切られました")).toBeVisible();
  await expect(
    participant.getByRole("button", { name: "変更する" }),
  ).toHaveCount(0);

  await page
    .getByRole("region", { name: "お店ごとの集計（票数順）" })
    .getByRole("article", { name: "ダイニング 風" })
    .getByRole("button", { name: "このお店に決定" })
    .click();
  await page.getByRole("button", { name: "決定する" }).click();
  await expect(page.getByText("ダイニング 風に決定しました")).toBeVisible();

  await participant.reload();
  await expect(
    participant
      .getByRole("region", { name: "このお店に決まりました" })
      .getByRole("article", { name: "ダイニング 風" }),
  ).toBeVisible();
  await context.close();
});
