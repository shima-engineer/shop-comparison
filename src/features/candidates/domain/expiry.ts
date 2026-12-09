// 候補の選択は最終操作から24時間で破棄する（SP3）
export const CANDIDATES_TTL_MS = 24 * 60 * 60 * 1000;

export function isCandidatesExpired(updatedAt: number, now: number): boolean {
  return now - updatedAt >= CANDIDATES_TTL_MS;
}
