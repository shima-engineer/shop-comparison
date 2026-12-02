import { expect, test } from "@playwright/test";

const credit = "Powered by ホットペッパーグルメ Webサービス";

test.describe("共通レイアウト（SP9）", () => {
  for (const path of ["/", "/about", "/no-such-page"]) {
    test(`AC9-3 ${path} にクレジットが表示される`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole("contentinfo")).toContainText(credit);
    });
  }

  test("AC9-6 フッターから「このサービスについて」を開ける", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "このサービスについて" }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: "このサービスについて" }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { level: 2 })).toHaveCount(5);
  });

  test("存在しないURLでは「ページが見つかりません」を表示する", async ({
    page,
  }) => {
    const response = await page.goto("/no-such-page");
    expect(response?.status()).toBe(404);
    await expect(
      page.getByText("このページは存在しないか、期限が切れています"),
    ).toBeVisible();
  });
});

test.describe("セキュリティヘッダー（architecture.md 3.2）", () => {
  test("全ページにReferrer-Policy・X-Frame-Options・X-Content-Type-Optionsが付く", async ({
    request,
  }) => {
    const response = await request.get("/");
    expect(response.headers()).toMatchObject({
      "referrer-policy": "no-referrer",
      "x-frame-options": "DENY",
      "x-content-type-options": "nosniff",
    });
    expect(response.headers()["x-robots-tag"]).toBeUndefined();
  });

  for (const path of ["/p/example", "/admin/example"]) {
    test(`${path} には検索エンジンに載せないヘッダーが付く`, async ({
      request,
    }) => {
      const response = await request.get(path);
      expect(response.headers()["x-robots-tag"]).toBe("noindex, nofollow");
    });
  }
});
