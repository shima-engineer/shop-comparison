"use client";

import { useEffect } from "react";
import { clearCandidates } from "../hooks/useCandidates";

// 投票ページの作成後、作成完了画面を表示した時点で候補の選択を破棄する（SP4 処理3）。
// 作成画面で消すと、移動する前に「候補が選ばれていません」が一瞬表示されるため
export function ClearCandidatesOnMount() {
  useEffect(() => {
    clearCandidates();
  }, []);
  return null;
}
