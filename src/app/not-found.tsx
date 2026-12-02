import Link from "next/link";

// 存在しない・期限切れ・権限がないURLを区別せずに表示する（SP4・SP9）
export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-md space-y-4 p-4 py-16 text-center">
      <h1 className="text-xl font-bold">ページが見つかりません</h1>
      <p>このページは存在しないか、期限が切れています</p>
      <Link href="/" className="inline-block underline">
        トップへ
      </Link>
    </main>
  );
}
