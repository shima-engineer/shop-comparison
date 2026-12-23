import { getServerEnv } from "@/lib/env";
import { isValidCronAuthorization } from "@/server/auth/cronSecret";
import { deleteExpiredData } from "@/server/cleanup";

// SP9 90日削除。Vercel Cron から1日1回呼ばれる（vercel.json・architecture.md 10.6）
export async function GET(request: Request): Promise<Response> {
  if (
    !isValidCronAuthorization(
      request.headers.get("authorization"),
      getServerEnv().CRON_SECRET,
    )
  ) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const result = await deleteExpiredData(new Date());
    // 件数のみを残す（個人情報・秘密値は含めない）
    console.info("期限切れのデータを削除しました", result);
    return Response.json(result);
  } catch (error) {
    console.error(
      "期限切れのデータの削除で想定外のエラーが発生しました",
      error instanceof Error ? error.name : "unknown",
    );
    return new Response("Internal Server Error", { status: 500 });
  }
}
