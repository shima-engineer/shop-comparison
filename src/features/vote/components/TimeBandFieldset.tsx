import type { UseFormRegisterReturn } from "react-hook-form";
import { timeBandLabels, timeBands } from "@/features/poll/domain/timeBands";

type Props = {
  registration: UseFormRegisterReturn<"timeBand">;
  error?: string;
};

// SC-05 ①時間帯の5択（SP6）。新規の投票と変更で使う
export function TimeBandFieldset({ registration, error }: Props) {
  return (
    <fieldset className="space-y-2">
      <legend className="font-bold">① 行ける時間帯は？</legend>
      <div className="grid gap-2">
        {timeBands.map((timeBand) => (
          <label
            key={timeBand}
            className="flex items-center gap-2 rounded-md border p-3 text-sm has-checked:border-primary has-checked:bg-muted"
          >
            <input type="radio" value={timeBand} {...registration} />
            {timeBandLabels[timeBand]}
          </label>
        ))}
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
