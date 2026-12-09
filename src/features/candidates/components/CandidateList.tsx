"use client";

import Link from "next/link";
import { useEffect, useState, type ComponentType } from "react";
import { ErrorMessage } from "@/components/feedback/ErrorMessage";
import { Button } from "@/components/ui/button";
import { ShopCard } from "@/features/shop/components/ShopCard";
import { ShopCardSkeleton } from "@/features/shop/components/ShopCardSkeleton";
import { VacancyNotice } from "@/features/shop/components/VacancyNotice";
import { getCandidateShops } from "../actions";
import type { CandidateShop } from "../domain/candidateShop";
import { MAX_CANDIDATES, remainingToMinimum } from "../domain/candidates";
import { clearCandidates, removeFromCandidates } from "../hooks/useCandidates";
import { UnavailableShopCard } from "./UnavailableShopCard";

const NETWORK_ERROR_MESSAGE =
  "通信できませんでした。電波の良い場所で再試行してください";

// 候補一覧の下に差し込む部品（投票ページの作成フォームなど）。候補の機能は中身を知らずに、選んだ店舗IDと選択の破棄を渡す
export type CandidatesFooter = ComponentType<{
  shopIds: string[];
  clearCandidates: () => void;
}>;

type Props = {
  shopIds: string[];
  footer?: CandidatesFooter;
};

// SC-02 候補一覧。店舗情報は表示のたびにAPIから取得し、外したときは取得済みの情報から消す（APIは呼び直さない）
export function CandidateList({ shopIds, footer: Footer }: Props) {
  const [shopsById, setShopsById] = useState<Record<string, CandidateShop>>({});
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const missingKey = shopIds.filter((id) => !(id in shopsById)).join(",");
  const isLoading = missingKey !== "" && error === null;

  useEffect(() => {
    if (missingKey === "") return;
    // 画面を離れた後や再取得の後に、古い応答で表示を上書きしない
    let isCurrent = true;
    async function load() {
      try {
        const response = await getCandidateShops(shopIds);
        if (!isCurrent) return;
        if (!response.ok) {
          setError(response.error.message);
          return;
        }
        setError(null);
        setShopsById(
          Object.fromEntries(response.data.map((shop) => [shop.shopId, shop])),
        );
      } catch {
        if (isCurrent) setError(NETWORK_ERROR_MESSAGE);
      }
    }
    // useEffect の関数自体は async にできないため、例外を内側で処理する load を呼ぶ
    void load();
    return () => {
      isCurrent = false;
    };
  }, [missingKey, attempt, shopIds]);

  function retry() {
    setError(null);
    setAttempt((count) => count + 1);
  }

  const remaining = remainingToMinimum(shopIds);

  return (
    <section className="space-y-3" aria-labelledby="candidates-heading">
      <h1 id="candidates-heading" className="text-lg font-bold">
        候補のお店（{shopIds.length}店）
      </h1>
      <VacancyNotice scope="list" />
      {/* 店舗写真を表示する画面に必要な表記（tech-stack.md T1・SP9） */}
      <p className="text-xs text-muted-foreground">
        画像提供：ホットペッパー グルメ
      </p>
      {remaining > 0 ? (
        <p role="status" className="text-sm font-bold text-destructive">
          候補を2店以上選んでください
        </p>
      ) : null}
      {error ? <ErrorMessage message={error} onRetry={retry} /> : null}

      {isLoading ? (
        <ShopCardSkeleton
          label="お店の情報を読み込み中"
          count={shopIds.length}
        />
      ) : (
        <ul className="space-y-3">
          {shopIds.map((shopId) => {
            const shop = shopsById[shopId];
            const removeButton = (
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => removeFromCandidates(shopId)}
              >
                候補から外す
              </Button>
            );
            return (
              <li key={shopId}>
                {shop?.status === "available" ? (
                  <ShopCard shop={shop.card}>{removeButton}</ShopCard>
                ) : (
                  <UnavailableShopCard
                    message={
                      shop?.status === "unavailable"
                        ? "このお店の情報は取得できません（掲載が終了した可能性があります）。候補から外してください"
                        : "お店の情報を取得できませんでした"
                    }
                  >
                    {removeButton}
                  </UnavailableShopCard>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {shopIds.length < MAX_CANDIDATES ? (
        <Button asChild variant="outline" className="w-full">
          <Link href="/">＋ 候補を追加する</Link>
        </Button>
      ) : null}

      {Footer ? (
        <Footer shopIds={shopIds} clearCandidates={clearCandidates} />
      ) : null}
    </section>
  );
}
