import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const alias = {
  "@": fileURLToPath(new URL("./src", import.meta.url)),
  // server-only はNext.jsのサーバー環境以外で読み込むと例外を投げるため、テストでは空のモジュールに置き換える
  "server-only": fileURLToPath(
    new URL("./tests/support/empty.ts", import.meta.url),
  ),
};

// 結合テストは全テーブルを空にするため、開発用DBとは別のテスト用DBを既定にする
// globalSetup（マイグレーション適用）からも同じ値を参照できるよう、プロセスの環境変数として確定させる
process.env.INTEGRATION_DATABASE_URL ??=
  "postgresql://postgres:postgres@localhost:5432/shop_test";
const integrationDatabaseUrl = process.env.INTEGRATION_DATABASE_URL;

export default defineConfig({
  plugins: [react()],
  resolve: { alias },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          environment: "jsdom",
          setupFiles: ["./vitest.setup.ts"],
          include: ["src/**/*.test.{ts,tsx}"],
        },
      },
      {
        extends: true,
        test: {
          name: "integration",
          environment: "node",
          include: ["tests/integration/**/*.test.ts"],
          globalSetup: ["./tests/integration/globalSetup.ts"],
          setupFiles: ["./tests/integration/setup.ts"],
          // 同じDBを使うため、テストファイルを並列に実行しない
          fileParallelism: false,
          env: {
            DATABASE_URL: integrationDatabaseUrl,
            HOTPEPPER_MODE: "mock",
            CRON_SECRET: "integration-test-cron-secret-0000000000",
            IP_HASH_SECRET: "integration-test-ip-hash-secret-000000000",
            APP_BASE_URL: "http://localhost:3000",
          },
        },
      },
    ],
  },
});
