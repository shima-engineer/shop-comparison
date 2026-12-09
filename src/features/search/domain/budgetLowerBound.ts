// 予算区分の名前（例:「3001～4000円」「～1000円」「30001円～」）から下限額を取り出す（SP1 予算が安い順）
export function budgetLowerBound(budgetName: string | null): number | null {
  if (!budgetName) return null;
  const name = budgetName.trim();
  if (/^[～~]/.test(name)) return 0;
  const match = /^(\d+)/.exec(name);
  return match ? Number(match[1]) : null;
}
