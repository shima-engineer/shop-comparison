// 候補店舗の選択（SP3）。候補は選んだ順に並べ、2〜5店に限る
export const MIN_CANDIDATES = 2;
export const MAX_CANDIDATES = 5;

export function addCandidate(shopIds: string[], shopId: string): string[] {
  if (shopIds.includes(shopId) || shopIds.length >= MAX_CANDIDATES) {
    return shopIds;
  }
  return [...shopIds, shopId];
}

export function removeCandidate(shopIds: string[], shopId: string): string[] {
  return shopIds.filter((id) => id !== shopId);
}

export function canAddCandidate(shopIds: string[]): boolean {
  return shopIds.length < MAX_CANDIDATES;
}

// 候補を確認するまでに、あと何店選ぶ必要があるか（AC3-1）
export function remainingToMinimum(shopIds: string[]): number {
  return Math.max(0, MIN_CANDIDATES - shopIds.length);
}
