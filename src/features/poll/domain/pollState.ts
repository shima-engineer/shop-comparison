// 1つの投票ページで受け付ける新規回答の上限（SP6。上限に達しても回答の変更はできる）
export const MAX_ANSWERS = 30;

// 投票ページの状態（SP6）。決定済みは poll_decisions の行の有無で判定する（database.md DB4）
export type PollState = "open" | "closed" | "decided";

export const pollStateLabels: Record<PollState, string> = {
  open: "受付中",
  closed: "締切",
  decided: "決定済み",
};

export function toPollState(
  status: "OPEN" | "CLOSED",
  decidedShopId: string | null,
): PollState {
  if (decidedShopId !== null) return "decided";
  return status === "OPEN" ? "open" : "closed";
}

// 「回答 4/6人」。参加予定人数が未入力なら「回答 4人」（SP6）
export function answerCountText(
  answerCount: number,
  expectedParticipants: number | null,
): string {
  return expectedParticipants === null
    ? `回答 ${answerCount}人`
    : `回答 ${answerCount}/${expectedParticipants}人`;
}
