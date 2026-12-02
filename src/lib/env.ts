import "server-only";
import { z } from "zod";

const serverEnvSchema = z
  .object({
    DATABASE_URL: z.url(),
    HOTPEPPER_MODE: z.enum(["live", "mock"]).default("live"),
    HOTPEPPER_API_KEY: z.string().min(1).optional(),
    // 推測されないよう十分な長さの秘密値を要求する（architecture.md 13.2）
    CRON_SECRET: z.string().min(32),
    IP_HASH_SECRET: z.string().min(32),
    APP_BASE_URL: z.url(),
  })
  .refine(
    (env) =>
      env.HOTPEPPER_MODE === "mock" || env.HOTPEPPER_API_KEY !== undefined,
    {
      message: "HOTPEPPER_MODE=live の場合は HOTPEPPER_API_KEY が必要です",
      path: ["HOTPEPPER_API_KEY"],
    },
  );

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function parseServerEnv(
  source: Record<string, string | undefined>,
): ServerEnv {
  const result = serverEnvSchema.safeParse(source);
  if (!result.success) {
    // 値そのものは秘密情報を含み得るため、エラーには項目名だけを含める
    const names = [
      ...new Set(result.error.issues.map((issue) => issue.path.join("."))),
    ];
    throw new Error(`環境変数が不足または不正です: ${names.join(", ")}`);
  }
  return result.data;
}

let cachedEnv: ServerEnv | undefined;

// ビルド時に値が未設定でも失敗しないよう、初めて使うときに検証する
export function getServerEnv(): ServerEnv {
  cachedEnv ??= parseServerEnv(process.env);
  return cachedEnv;
}
