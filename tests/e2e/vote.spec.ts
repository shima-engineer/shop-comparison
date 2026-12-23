import { expect, test, type Browser, type Page } from "@playwright/test";

// 作成回数の制限（同じ送信元から1時間に20件）をテストファイルごとに分ける。198.51.100.0/24 は文書用に予約されたアドレス
test.use({ extraHTTPHeaders: { "x-forwarded-for": "198.51.100.9" } });

// 固定データ（src/server/hotpepper/mockData.ts）の架空店舗で投票ページを作り、参加者用URLを返す
async function createPollUrl(page: Page) {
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
  return page.url();
}

// 参加者ごとに別の端末（Cookie・保存領域なし）で開く
async function openAsParticipant(browser: Browser, pollUrl: string) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(pollUrl);
  return { context, page };
}

async function vote(page: Page, shopName: string, nickname: string) {
  await page.getByLabel("夜がいい").check();
  await page
    .getByRole("article", { name: shopName })
    .getByLabel("このお店に投票")
    .check();
  await page.getByLabel("③ ニックネーム").fill(nickname);
  await page.getByRole("button", { name: "投票する" }).click();
}

test("参加者が時間帯・お店・ニックネームを入れて投票すると、「投票しました」と回答人数が更新され、回答者トークンはHttpOnly Cookieに保存される", async ({
  page,
  browser,
}) => {
  const pollUrl = await createPollUrl(page);
  const { context, page: participant } = await openAsParticipant(
    browser,
    pollUrl,
  );
  await expect(participant.getByText("回答 0/6人")).toBeVisible();

  await vote(participant, "和食 さくら", "たろう");

  await expect(participant.getByRole("status")).toHaveText("投票しました");
  await expect(participant.getByText("回答 1/6人")).toBeVisible();
  const voterCookie = (await context.cookies()).find(
    (cookie) => cookie.name === "voter_token",
  );
  expect(voterCookie).toMatchObject({
    httpOnly: true,
    secure: true,
    sameSite: "Lax",
    path: new URL(pollUrl).pathname,
  });
  expect(await participant.evaluate(() => document.cookie)).not.toContain(
    "voter_token",
  );
  await context.close();
});

test("AC6-1 未入力のまま「投票する」を押すと送信されず、各項目にエラーが表示される", async ({
  page,
  browser,
}) => {
  const pollUrl = await createPollUrl(page);
  const { context, page: participant } = await openAsParticipant(
    browser,
    pollUrl,
  );

  await participant.getByRole("button", { name: "投票する" }).click();

  await expect(participant.getByText("時間帯を選んでください")).toBeVisible();
  await expect(participant.getByText("お店を1つ選んでください")).toBeVisible();
  await expect(
    participant.getByText("ニックネームを入力してください"),
  ).toBeVisible();
  // 最初の未入力項目へ移動する
  await expect(participant.getByLabel("昼しか行けない")).toBeFocused();
  await expect(participant.getByText("回答 0/6人")).toBeVisible();
  await context.close();
});

test("AC6-2・AC6-5 同じ名前では投票できず、他の参加者の名前・票数は画面にも通信にも含まれない", async ({
  page,
  browser,
}) => {
  const pollUrl = await createPollUrl(page);
  const first = await openAsParticipant(browser, pollUrl);
  await vote(first.page, "炭火焼 たけ", "Taro");
  await expect(first.page.getByRole("status")).toHaveText("投票しました");
  await first.context.close();

  const second = await openAsParticipant(browser, pollUrl);
  const responses: string[] = [];
  second.page.on("response", async (response) => {
    responses.push(await response.text().catch(() => ""));
  });
  await second.page.reload();
  await expect(second.page.getByText("回答 1/6人")).toBeVisible();
  expect(await second.page.content()).not.toContain("Taro");

  await vote(second.page, "炭火焼 たけ", "ｔａｒｏ");

  await expect(
    second.page.getByText("この名前はすでに使われています（例: たろう2）"),
  ).toBeVisible();
  await expect(second.page.getByLabel("③ ニックネーム")).toBeFocused();
  await expect(second.page.getByText("回答 1/6人")).toBeVisible();
  expect(responses.join("\n")).not.toContain("Taro");
  await second.context.close();
});

test("AC6-3・AC6-4 同じ端末で開き直すと自分の回答が表示されて時間帯とお店を変更でき、回答人数は増えない。別の端末では未回答", async ({
  page,
  browser,
}) => {
  const pollUrl = await createPollUrl(page);
  const { context, page: participant } = await openAsParticipant(
    browser,
    pollUrl,
  );
  await vote(participant, "和食 さくら", "たろう");
  await expect(participant.getByRole("status")).toHaveText("投票しました");

  await participant.reload();
  const ownAnswer = participant.getByRole("region", { name: "自分の回答" });
  await expect(ownAnswer).toHaveText(
    /投票済み: 和食 さくら／夜がいい（たろう）/,
  );
  await expect(
    participant.getByRole("button", { name: "投票する" }),
  ).toHaveCount(0);

  await participant.getByRole("button", { name: "変更する" }).click();
  await expect(participant.getByLabel("夜がいい")).toBeChecked();
  await expect(participant.getByLabel("③ ニックネーム")).toHaveCount(0);
  await participant.getByLabel("昼しか行けない").check();
  await participant
    .getByRole("article", { name: "焼肉 ひので" })
    .getByLabel("このお店に投票")
    .check();
  await participant.getByRole("button", { name: "投票する" }).click();

  await expect(participant.getByRole("status")).toHaveText("投票しました");
  await expect(ownAnswer).toHaveText(
    /投票済み: 焼肉 ひので／昼しか行けない（たろう）/,
  );
  await expect(participant.getByText("回答 1/6人")).toBeVisible();
  await context.close();

  const other = await openAsParticipant(browser, pollUrl);
  await expect(other.page.getByText("回答 1/6人")).toBeVisible();
  await expect(
    other.page.getByRole("region", { name: "自分の回答" }),
  ).toHaveCount(0);
  await expect(
    other.page.getByRole("button", { name: "投票する" }),
  ).toBeVisible();
  await other.context.close();
});

test("入力途中の内容は外部のページから戻っても復元され、投票後は破棄される", async ({
  page,
  browser,
}) => {
  const pollUrl = await createPollUrl(page);
  const { context, page: participant } = await openAsParticipant(
    browser,
    pollUrl,
  );
  await participant.getByLabel("どちらでもいい").check();
  await participant
    .getByRole("article", { name: "炭火焼 たけ" })
    .getByLabel("このお店に投票")
    .check();
  await participant.getByLabel("③ ニックネーム").fill("はなこ");

  // 店舗の詳細を見に外部のページへ移動して戻る
  await participant.goto("/about");
  await participant.goBack();

  await expect(participant.getByLabel("どちらでもいい")).toBeChecked();
  await expect(
    participant
      .getByRole("article", { name: "炭火焼 たけ" })
      .getByLabel("このお店に投票"),
  ).toBeChecked();
  await expect(participant.getByLabel("③ ニックネーム")).toHaveValue("はなこ");

  await participant.getByRole("button", { name: "投票する" }).click();
  await expect(participant.getByRole("status")).toHaveText("投票しました");
  const pollId = new URL(pollUrl).pathname.split("/").at(-1);
  expect(
    await participant.evaluate(
      (key) => localStorage.getItem(key),
      `vote-draft:${pollId}`,
    ),
  ).toBeNull();
  await context.close();
});
