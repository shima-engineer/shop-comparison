"use client";

import { Button } from "@/components/ui/button";
import { canAddCandidate, MAX_CANDIDATES } from "../domain/candidates";
import {
  addToCandidates,
  removeFromCandidates,
  useCandidates,
} from "../hooks/useCandidates";

type Props = {
  shopId: string;
};

// 店舗カードの下に差し込む「候補に追加／外す」（SP3）
export function CandidateToggle({ shopId }: Props) {
  const candidates = useCandidates();
  // 保存した選択を読み込むまでは、誤操作を避けるため押せない状態で表示する
  if (!candidates.isLoaded) {
    return (
      <Button type="button" variant="outline" className="w-full" disabled>
        候補に追加
      </Button>
    );
  }

  if (candidates.shopIds.includes(shopId)) {
    return (
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-bold">✓ 候補に追加済み</p>
        <Button
          type="button"
          variant="outline"
          onClick={() => removeFromCandidates(shopId)}
        >
          候補から外す
        </Button>
      </div>
    );
  }

  const canAdd = canAddCandidate(candidates.shopIds);
  return (
    <div className="space-y-1">
      <Button
        type="button"
        className="w-full"
        disabled={!canAdd}
        onClick={() => addToCandidates(shopId)}
      >
        候補に追加
      </Button>
      {canAdd ? null : (
        <p className="text-center text-xs text-muted-foreground">
          候補は{MAX_CANDIDATES}店までです
        </p>
      )}
    </div>
  );
}
