import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// Next.jsと同じく .env.local を優先して読み込む（Prismaのコマンドは .env.local を自動では読まないため）
config({ path: [".env.local", ".env"], quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  // env() は未設定だと設定ファイルの読み込み自体が失敗し、DBに接続しない prisma generate（postinstall）まで止まるため使わない。
  // 未設定でマイグレーションを実行した場合は、Prisma が接続先がないことをエラーで知らせる。
  datasource: {
    url: process.env.DATABASE_URL,
  },
});
