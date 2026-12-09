"use client";

import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { lineShareUrl } from "../domain/lineShareUrl";
import { useCopy } from "../hooks/useCopy";

export const SHARE_TEXT_MAX_LENGTH = 1000;

type Props = {
  label: string;
  initialText: string;
};

// 共有文の編集欄と「LINEで送る」「コピー」（SP5）。編集内容は保存しない（開き直すとテンプレートに戻る）
export function ShareTextBox({ label, initialText }: Props) {
  const textareaId = useId();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState(initialText);
  const { message, copy } = useCopy();

  return (
    <div className="space-y-2">
      <label htmlFor={textareaId} className="text-sm font-medium">
        {label}
      </label>
      <textarea
        id={textareaId}
        ref={textareaRef}
        value={text}
        maxLength={SHARE_TEXT_MAX_LENGTH}
        onChange={(event) => setText(event.target.value)}
        rows={9}
        className="w-full rounded-md border bg-background p-3 text-sm leading-relaxed"
      />
      <p className="text-xs text-muted-foreground">日時などを書き足せます</p>
      <div className="flex gap-2">
        {/* window.open はアプリ内ブラウザで止められやすいため、通常のリンクにする（tech-stack.md T4） */}
        <Button asChild className="flex-1">
          <a href={lineShareUrl(text)}>LINEで送る</a>
        </Button>
        <Button
          type="button"
          variant="outline"
          className="flex-1"
          onClick={() => {
            if (textareaRef.current) void copy(textareaRef.current);
          }}
        >
          コピー
        </Button>
      </div>
      <p role="status" className="text-sm">
        {message}
      </p>
    </div>
  );
}
