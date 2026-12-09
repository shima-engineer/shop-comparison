import { useState } from "react";

type CopyStatus = "idle" | "copied" | "manual";

const STATUS_MESSAGES: Record<CopyStatus, string> = {
  idle: "",
  copied: "コピーしました",
  manual: "長押しでコピーしてください",
};

type CopyTarget = HTMLTextAreaElement | HTMLInputElement;

function copyBySelection(target: CopyTarget): boolean {
  target.focus();
  target.select();
  try {
    // クリップボードAPIが使えないアプリ内ブラウザ向けの代替手段（tech-stack.md T4 ②）
    return document.execCommand("copy");
  } catch {
    return false;
  }
}

// コピーは「クリップボードAPI → 全選択してコピー → 全選択のまま長押しを案内」の順に試す（SP5・tech-stack.md T4）
export function useCopy() {
  const [status, setStatus] = useState<CopyStatus>("idle");

  async function copy(target: CopyTarget) {
    try {
      await navigator.clipboard.writeText(target.value);
      setStatus("copied");
      return;
    } catch {
      // 非対応・権限なしの場合は次の手段へ
    }
    setStatus(copyBySelection(target) ? "copied" : "manual");
  }

  return { message: STATUS_MESSAGES[status], copy };
}
