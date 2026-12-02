import { defineConfig, devices } from "@playwright/test";

// 作業環境にPlaywright本体と異なる版のブラウザしかない場合に、その実行ファイルを指定できるようにする
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://localhost:3000",
    trace: "off",
  },
  projects: [
    {
      // スマホ優先（要件定義書8章）のため、スマホ端末のエミュレーションで実行する
      name: "mobile-chromium",
      use: {
        ...devices["Pixel 7"],
        ...(executablePath ? { launchOptions: { executablePath } } : {}),
      },
    },
  ],
  webServer: {
    command: "pnpm dev",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
