"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ShopMasters, ShopSearchConditions } from "@/lib/shop";
import {
  defaultSearchFormValues,
  KEYWORD_MAX_LENGTH,
  searchConditionsSchema,
  toShopSearchConditions,
  type SearchFormInput,
  type SearchFormValues,
} from "../schema";
import { AreaPicker } from "./AreaPicker";

type Props = {
  masters: ShopMasters;
  onSearch: (conditions: ShopSearchConditions) => Promise<void>;
  // 戻ったときに、保存した検索条件を復元するための初期値（SP1）
  defaultValues?: SearchFormInput;
};

const preferenceOptions = [
  { name: "nonSmoking", label: "禁煙席あり" },
  { name: "lunch", label: "ランチあり" },
  { name: "course", label: "コースあり" },
] as const;

const selectClassName =
  "h-10 w-full rounded-md border bg-background px-2 text-sm";

export function SearchForm({
  masters,
  onSearch,
  defaultValues = defaultSearchFormValues,
}: Props) {
  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SearchFormInput, unknown, SearchFormValues>({
    resolver: zodResolver(searchConditionsSchema),
    defaultValues,
  });

  const submit = handleSubmit(async (values) => {
    await onSearch(toShopSearchConditions(values));
  });

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="space-y-1">
        <p className="text-sm font-bold">
          エリア{" "}
          <span className="rounded border px-1 text-xs font-normal">必須</span>
        </p>
        <Controller
          control={control}
          name="areaCodes"
          render={({ field, fieldState }) => (
            <AreaPicker
              areas={masters.areas}
              value={field.value}
              onChange={field.onChange}
              invalid={fieldState.invalid}
            />
          )}
        />
        {errors.areaCodes ? (
          <p role="alert" className="text-sm text-destructive">
            {errors.areaCodes.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-1">
        <Label htmlFor="keyword">キーワード</Label>
        <Input
          id="keyword"
          placeholder="駅名・料理名など"
          maxLength={KEYWORD_MAX_LENGTH}
          {...register("keyword")}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label htmlFor="genreCode">ジャンル</Label>
          {/* スマホでは端末標準の選択画面が開くため、標準の select を使う */}
          <select
            id="genreCode"
            className={selectClassName}
            {...register("genreCode")}
          >
            <option value="">指定なし</option>
            {masters.genres.map((genre) => (
              <option key={genre.code} value={genre.code}>
                {genre.name}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="budgetCode">予算（夜の目安）</Label>
          <select
            id="budgetCode"
            className={selectClassName}
            {...register("budgetCode")}
          >
            <option value="">指定なし</option>
            {masters.budgets.map((budget) => (
              <option key={budget.code} value={budget.code}>
                {budget.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-bold">こだわり</legend>
        <div className="flex flex-wrap gap-4">
          {preferenceOptions.map((option) => (
            <Controller
              key={option.name}
              control={control}
              name={option.name}
              render={({ field }) => (
                <div className="flex items-center gap-2">
                  <Checkbox
                    id={option.name}
                    checked={field.value}
                    onCheckedChange={(state) => field.onChange(state === true)}
                  />
                  <Label htmlFor={option.name}>{option.label}</Label>
                </div>
              )}
            />
          ))}
        </div>
      </fieldset>

      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? "検索中…" : "検索"}
      </Button>
    </form>
  );
}
