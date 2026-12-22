import {
  timeBandLabels,
  timeBands,
  type TimeBand,
} from "@/features/poll/domain/timeBands";

type Props = {
  counts: Record<TimeBand, number>;
};

// SC-04 ⑤時間帯の集計: 5区分それぞれの人数（SP7）
export function TimeBandTally({ counts }: Props) {
  return (
    <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm">
      {timeBands.map((timeBand) => (
        <div key={timeBand} className="contents">
          <dt>{timeBandLabels[timeBand]}</dt>
          <dd className="text-right">{counts[timeBand]}人</dd>
        </div>
      ))}
    </dl>
  );
}
