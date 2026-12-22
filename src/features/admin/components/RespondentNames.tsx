type Props = {
  names: string[];
};

// SC-04 ⑥回答した人: 名前のみ（五十音順）。誰がどのお店・時間帯を選んだかは表示しない（AC7-5）
export function RespondentNames({ names }: Props) {
  return (
    <div className="space-y-1 text-sm">
      <p>{names.join("、")}（五十音順）</p>
      <p className="text-xs text-muted-foreground">
        誰がどのお店・時間帯を選んだかは表示されません
      </p>
    </div>
  );
}
