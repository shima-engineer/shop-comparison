import { expect, test } from "@playwright/test";

// 作成回数の制限（同じ送信元から1時間に20件）をテストファイルごとに分ける。198.51.100.0/24 は文書用に予約されたアドレス
test.use({ extraHTTPHeaders: { "x-forwarded-for": "198.51.100.3" } });

test("候補を2店選んで投票ページを作ると、参加者用URLへ移動し、管理トークンはHttpOnly Cookieに保存される", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "エリアを選ぶ（5つまで）" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("渋谷").click();
  await dialog.getByRole("button", { name: "決定" }).click();
  await page.getByRole("button", { name: "検索" }).click();

  const addButtons = page
    .getByRole("region", { name: "検索結果" })
    .getByRole("button", { name: "候補に追加" });
  await addButtons.first().click();
  await addButtons.first().click();
  await page.getByRole("link", { name: "候補を確認する" }).click();

  await expect(page).toHaveURL("/new");
  await page.getByLabel(/タイトル/).fill("12/5 同期ごはん");
  await page.getByLabel(/参加予定人数/).fill("6");
  await page.getByRole("button", { name: "投票ページを作る" }).click();

  // 参加者用URL（投票IDは22文字）へ移動し、作成完了画面を表示する
  await expect(page).toHaveURL(/\/p\/[A-Za-z0-9_-]{22}$/);
  await expect(
    page.getByRole("heading", { name: "投票ページができました" }),
  ).toBeVisible();
  const adminCookie = (await context.cookies()).find(
    (cookie) => cookie.name === "admin_tokens",
  );
  expect(adminCookie).toMatchObject({
    httpOnly: true,
    secure: true,
    sameSite: "Lax",
    path: "/",
  });
  // JavaScript からは管理トークンを読めない
  expect(await page.evaluate(() => document.cookie)).not.toContain(
    "admin_tokens",
  );

  // 履歴を置き換えているため、戻ると作成画面ではなく検索画面に戻り、候補の選択は破棄されている
  await page.goBack();
  await expect(page).toHaveURL("/");
  await expect(page.getByText("候補 0/5店")).toBeVisible();
});

test("AC4-2 参加予定人数が範囲外のときは作成できない", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() =>
    localStorage.setItem(
      "candidates",
      JSON.stringify({
        shopIds: ["MOCK000001", "MOCK000002"],
        updatedAt: Date.now(),
      }),
    ),
  );
  await page.goto("/new");
  await page.getByLabel(/参加予定人数/).fill("31");
  await page.getByRole("button", { name: "投票ページを作る" }).click();

  await expect(page.getByText("2〜30人で入力してください")).toBeVisible();
  await expect(page).toHaveURL("/new");
});
