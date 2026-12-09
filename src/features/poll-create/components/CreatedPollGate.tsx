"use client";

import type { ReactNode } from "react";
import { useIsCreatedPoll } from "../hooks/useCreatedPollMarker";

type Props = {
  pollId: string;
  // このタブで作成した直後に表示する作成完了画面（SC-03）
  created: ReactNode;
  // それ以外で開いたときの画面
  fallback: ReactNode;
};

// 参加者用URLで、作成完了画面と投票画面を切り替える（画面設計 SC-03）
export function CreatedPollGate({ pollId, created, fallback }: Props) {
  const marker = useIsCreatedPoll(pollId);
  if (!marker.isLoaded) return null;
  return marker.isCreated ? created : fallback;
}
