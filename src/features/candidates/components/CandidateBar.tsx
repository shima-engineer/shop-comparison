"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { MAX_CANDIDATES, remainingToMinimum } from "../domain/candidates";
import { useCandidates } from "../hooks/useCandidates";

// 画面下部の候補バー（SP3・画面設計 SC-01）
export function CandidateBar() {
  const candidates = useCandidates();
  const shopIds = candidates.isLoaded ? candidates.shopIds : [];
  const remaining = remainingToMinimum(shopIds);

  return (
    // フッターのクレジットを隠さないよう、fixed ではなく sticky にして本文の末尾で止める
    <div className="sticky bottom-0 -mx-4 border-t bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="flex items-center justify-between gap-3">
        <div className="text-sm" aria-live="polite">
          <p className="font-bold">
            候補 {shopIds.length}/{MAX_CANDIDATES}店
          </p>
          {remaining > 0 ? (
            <p className="text-xs text-muted-foreground">
              あと{remaining}店選んでください
            </p>
          ) : null}
        </div>
        {remaining > 0 ? (
          <Button type="button" disabled>
            候補を確認する
          </Button>
        ) : (
          <Button asChild>
            <Link href="/new">候補を確認する</Link>
          </Button>
        )}
      </div>
    </div>
  );
}
