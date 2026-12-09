// 名前の重複判定用（database.md 5章）。NFKC → 前後の空白除去 → 連続する空白を1つに → 英字を小文字化。
// 「Ｔａｒｏ」「taro 」は同じ名前とみなし、ひらがなとカタカナは区別する
export function normalizeNickname(nickname: string): string {
  return nickname.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
}

// 文字数はDBのCHECK制約（char_length）と同じく、サロゲートペア（絵文字など）も1文字として数える
export function countCharacters(value: string): number {
  return Array.from(value).length;
}
