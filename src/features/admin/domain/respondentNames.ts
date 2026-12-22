// 回答者名を日本語の照合順（五十音順）に並べる。回答順にすると、更新前後の差分から誰がどの店を選んだか推測されやすいため（SP7・architecture.md D11）
const collator = new Intl.Collator("ja");

export function sortRespondentNames(names: string[]): string[] {
  return [...names].sort(collator.compare);
}
