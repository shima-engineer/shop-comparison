import Link from "next/link";

// メニュー・ナビゲーションは置かない（画面設計5章）
export function SiteHeader() {
  return (
    <header className="border-b">
      <div className="mx-auto w-full max-w-md px-4 py-3">
        <Link href="/" className="font-bold">
          お店決め（仮称）
        </Link>
      </div>
    </header>
  );
}
