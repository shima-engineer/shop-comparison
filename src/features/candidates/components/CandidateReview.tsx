"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ShopCardSkeleton } from "@/features/shop/components/ShopCardSkeleton";
import { useCandidates } from "../hooks/useCandidates";
import { CandidateList, type CandidatesFooter } from "./CandidateList";

type Props = {
  footer?: CandidatesFooter;
};

// SC-02 の候補確認。ブラウザに保存した候補を読み込んでから一覧を表示する
export function CandidateReview({ footer }: Props) {
  const candidates = useCandidates();
  if (!candidates.isLoaded) {
    return <ShopCardSkeleton label="候補を読み込み中" />;
  }

  if (candidates.shopIds.length === 0) {
    return (
      <div className="space-y-3 rounded-md border border-dashed p-4 text-center">
        <h1 className="font-bold">候補が選ばれていません</h1>
        <Button asChild>
          <Link href="/">お店を探す</Link>
        </Button>
      </div>
    );
  }

  return <CandidateList shopIds={candidates.shopIds} footer={footer} />;
}
