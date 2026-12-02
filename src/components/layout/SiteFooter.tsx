import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t">
      <div className="mx-auto w-full max-w-md space-y-1 px-4 py-4 text-center text-xs text-muted-foreground">
        <p>
          <Link href="/about" className="underline">
            このサービスについて
          </Link>
        </p>
        {/* ホットペッパーグルメ Webサービスのご利用案内で指定されたテキスト形式のクレジット。HTMLを改変しない（SP9・tech-stack.md T1） */}
        <p>
          Powered by{" "}
          <a href="http://webservice.recruit.co.jp/">
            ホットペッパーグルメ Webサービス
          </a>
        </p>
      </div>
    </footer>
  );
}
