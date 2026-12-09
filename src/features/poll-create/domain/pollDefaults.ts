// 投票ページの既定値（SP4）
export const DEFAULT_POLL_TITLE = "お店決めの投票";
export const POLL_LIFETIME_DAYS = 90;

// タイトル未入力のときは「お店決めの投票」を使う（AC4-1）。前後の空白はスキーマで除いた後の値を受け取る
export function resolvePollTitle(title: string): string {
  return title === "" ? DEFAULT_POLL_TITLE : title;
}

// 有効期限は作成から90日（要件8章）
export function pollExpiresAt(createdAt: Date): Date {
  return new Date(
    createdAt.getTime() + POLL_LIFETIME_DAYS * 24 * 60 * 60 * 1000,
  );
}
