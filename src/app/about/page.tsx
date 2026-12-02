import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "このサービスについて｜お店決め（仮称）",
};

// SP9「このサービスについて」の記載内容①〜⑤
const notices = [
  {
    heading: "お店の情報について",
    body: "お店の情報はホットペッパーグルメの掲載情報です。内容の正確さや、空席・予約の可否は保証しません。ご来店前にお店へご確認ください。",
  },
  {
    heading: "投票ページの保存期間",
    body: "投票ページは作成から90日で削除されます。",
  },
  {
    heading: "収集する情報",
    body: "収集するのはニックネームと回答内容のみです。氏名・連絡先は収集しません。",
  },
  {
    heading: "回答の見え方",
    body: "誰がどのお店を選んだかは、幹事を含め誰にも表示されません（運営者はサーバー上で参照し得ます）。",
  },
  {
    heading: "幹事用URLについて",
    body: "幹事用URLは、なくすと復旧できません。作成時に必ず保存してください。",
  },
];

export default function AboutPage() {
  return (
    <main className="mx-auto w-full max-w-md space-y-4 p-4">
      <h1 className="text-xl font-bold">このサービスについて</h1>
      {notices.map(({ heading, body }) => (
        <section key={heading} className="space-y-1">
          <h2 className="font-bold">{heading}</h2>
          <p className="text-sm">{body}</p>
        </section>
      ))}
      <Link href="/" className="inline-block underline">
        トップへ
      </Link>
    </main>
  );
}
