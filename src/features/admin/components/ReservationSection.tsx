import { Button } from "@/components/ui/button";
import { ShopsLoadError } from "@/features/poll/components/ShopsLoadError";

type Props = {
  pageUrl: string | null;
};

// SC-04 ②「予約する」欄（SP8）。電話番号はAPIから取得できないため電話ボタンは出さない（tech-stack.md T1）
export function ReservationSection({ pageUrl }: Props) {
  return (
    <section aria-labelledby="reservation-heading" className="space-y-2">
      <h3 id="reservation-heading" className="font-bold">
        予約する
      </h3>
      {pageUrl ? (
        <>
          <p className="text-sm">
            電話番号・ネット予約はホットペッパーの店舗ページで確認できます
          </p>
          <Button asChild className="w-full">
            <a href={pageUrl} target="_blank" rel="noreferrer noopener">
              ホットペッパーで予約・詳細を見る
            </a>
          </Button>
        </>
      ) : (
        <ShopsLoadError />
      )}
      {/* 空席を確定情報と誤解させない（SP8） */}
      <p className="text-sm font-medium">
        空席・予約: 未確認（お店にご確認ください）
      </p>
    </section>
  );
}
