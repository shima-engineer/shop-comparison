// LINEの送信先選択画面を開くURL。本文はUTF-8でパーセントエンコードする（SP5・tech-stack.md T4）
export function lineShareUrl(text: string): string {
  return `https://line.me/R/share?text=${encodeURIComponent(text)}`;
}
