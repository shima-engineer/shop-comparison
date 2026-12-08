import { z } from "zod";
import type { ShopSearchConditions } from "@/lib/shop";

export const MAX_AREAS = 5;
export const KEYWORD_MAX_LENGTH = 50;

// 画面（React Hook Form）とサーバー（#10 の Server Action）で共用する検索条件の検証（SP1）
export const searchConditionsSchema = z.object({
  areaCodes: z
    .array(z.string().min(1))
    .min(1, "エリアを選択してください")
    .max(MAX_AREAS, `エリアは${MAX_AREAS}つまで選べます`),
  // 空白のみは未入力として扱う。50文字を超える入力は画面側で止めるため、ここでは上限の保証のみ
  keyword: z.string().trim().max(KEYWORD_MAX_LENGTH),
  // 空文字は「指定なし」
  genreCode: z.string(),
  budgetCode: z.string(),
  nonSmoking: z.boolean(),
  lunch: z.boolean(),
  course: z.boolean(),
});

export type SearchFormInput = z.input<typeof searchConditionsSchema>;
export type SearchFormValues = z.output<typeof searchConditionsSchema>;

export const defaultSearchFormValues: SearchFormInput = {
  areaCodes: [],
  keyword: "",
  genreCode: "",
  budgetCode: "",
  nonSmoking: false,
  lunch: false,
  course: false,
};

export function toShopSearchConditions(
  values: SearchFormValues,
): ShopSearchConditions {
  return {
    areaCodes: values.areaCodes,
    ...(values.keyword ? { keyword: values.keyword } : {}),
    ...(values.genreCode ? { genreCode: values.genreCode } : {}),
    ...(values.budgetCode ? { budgetCode: values.budgetCode } : {}),
    ...(values.nonSmoking ? { nonSmoking: true } : {}),
    ...(values.lunch ? { lunch: true } : {}),
    ...(values.course ? { course: true } : {}),
  };
}
