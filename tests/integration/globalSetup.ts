import { execFileSync } from "node:child_process";

// 誤って本番・開発用のNeonを空にしないよう、明示的に許可された場合（neon-check ワークフロー）のみNeonで実行する
export default function setup(): void {
  const databaseUrl = process.env.INTEGRATION_DATABASE_URL;
  if (!databaseUrl) {
    throw new Error(
      "結合テストの INTEGRATION_DATABASE_URL が設定されていません",
    );
  }
  const isNeon = new URL(databaseUrl).hostname.endsWith(".neon.tech");
  if (isNeon && process.env.ALLOW_NEON_INTEGRATION_TEST !== "1") {
    throw new Error(
      "Neon に対する結合テストは ALLOW_NEON_INTEGRATION_TEST=1 の場合のみ実行できます",
    );
  }
  execFileSync("pnpm", ["exec", "prisma", "migrate", "deploy"], {
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL: databaseUrl },
  });
}
