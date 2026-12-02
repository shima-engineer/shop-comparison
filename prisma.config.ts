import { config } from "dotenv";
import { defineConfig, env } from "prisma/config";

// Next.jsと同じく .env.local を優先して読み込む（Prismaのコマンドは .env.local を自動では読まないため）
config({ path: [".env.local", ".env"], quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
