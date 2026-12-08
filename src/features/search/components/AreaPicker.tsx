"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import type { MasterItem } from "@/lib/shop";
import { MAX_AREAS } from "../schema";

type Props = {
  areas: MasterItem[];
  value: string[];
  onChange: (areaCodes: string[]) => void;
  invalid?: boolean;
};

// M-01 エリア選択。スマホでは画面下から出るシート、PC（sm以上）では中央のダイアログとして表示する（画面設計 M-01）
export function AreaPicker({ areas, value, onChange, invalid = false }: Props) {
  const [open, setOpen] = useState(false);
  // 「決定」までは選択を下書きとして持ち、閉じた場合は破棄する
  const [draft, setDraft] = useState<string[]>(value);
  const selectedNames = areas
    .filter((area) => value.includes(area.code))
    .map((area) => area.name);
  const isFull = draft.length >= MAX_AREAS;

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) setDraft(value);
    setOpen(nextOpen);
  }

  function toggle(code: string, checked: boolean) {
    setDraft((current) =>
      checked ? [...current, code] : current.filter((item) => item !== code),
    );
  }

  function apply() {
    onChange(draft);
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="h-auto min-h-10 w-full justify-start text-left whitespace-normal"
          aria-invalid={invalid}
        >
          {selectedNames.length > 0
            ? selectedNames.join("・")
            : `エリアを選ぶ（${MAX_AREAS}つまで）`}
        </Button>
      </DialogTrigger>
      <DialogContent className="top-auto bottom-0 max-h-[80vh] max-w-full translate-y-0 overflow-y-auto rounded-b-none sm:top-1/2 sm:bottom-auto sm:max-w-md sm:-translate-y-1/2 sm:rounded-xl">
        <DialogTitle>エリアを選ぶ</DialogTitle>
        <DialogDescription>
          選択中 {draft.length}/{MAX_AREAS}
          {isFull ? `（エリアは${MAX_AREAS}つまで選べます）` : null}
        </DialogDescription>
        <ul className="divide-y">
          {areas.map((area) => {
            const id = `area-${area.code}`;
            const checked = draft.includes(area.code);
            return (
              <li key={area.code} className="flex items-center gap-3 py-2">
                <Checkbox
                  id={id}
                  checked={checked}
                  disabled={!checked && isFull}
                  onCheckedChange={(state) => toggle(area.code, state === true)}
                />
                <Label htmlFor={id} className="flex-1">
                  {area.name}
                </Label>
              </li>
            );
          })}
        </ul>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={() => setDraft([])}>
            クリア
          </Button>
          <Button type="button" className="flex-1" onClick={apply}>
            決定
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
