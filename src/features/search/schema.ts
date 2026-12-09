import { z } from "zod";
import type { ShopSearchConditions } from "@/lib/shop";
import { sortOrders } from "./domain/sortShops";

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

// Server Action が受け取る検索条件（画面の SearchForm が送る形）。上限などの規則は画面のスキーマと同じものを使う
export const shopSearchConditionsSchema = z.object({
  areaCodes: searchConditionsSchema.shape.areaCodes,
  keyword: searchConditionsSchema.shape.keyword.optional(),
  genreCode: z.string().min(1).optional(),
  budgetCode: z.string().min(1).optional(),
  nonSmoking: z.boolean().optional(),
  lunch: z.boolean().optional(),
  course: z.boolean().optional(),
});

// 保存した検索条件をフォームの初期値に戻す（戻ったときの復元。SP1）
export function toSearchFormInput(
  conditions: ShopSearchConditions,
): SearchFormInput {
  return {
    areaCodes: conditions.areaCodes,
    keyword: conditions.keyword ?? "",
    genreCode: conditions.genreCode ?? "",
    budgetCode: conditions.budgetCode ?? "",
    nonSmoking: conditions.nonSmoking ?? false,
    lunch: conditions.lunch ?? false,
    course: conditions.course ?? false,
  };
}

// ブラウザに保存した検索条件・結果の検証（sessionStorage の値は外部入力として扱う。architecture.md 9章）
const cardValueSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("value"), text: z.string() }),
  z.object({ kind: z.literal("unconfirmed") }),
]);

const shopCardViewSchema = z.object({
  id: z.string(),
  name: z.string(),
  photoUrl: z.string().nullable(),
  genre: z.string().nullable(),
  station: z.string().nullable(),
  access: z.string().nullable(),
  budget: cardValueSchema,
  nonSmoking: cardValueSchema,
  lunch: cardValueSchema,
  night: cardValueSchema,
  course: cardValueSchema,
  privateRoom: cardValueSchema,
  freeDrink: cardValueSchema,
  openingHours: cardValueSchema,
  holidays: cardValueSchema,
  pageUrl: z.string().nullable(),
  googleMapsUrl: z.string(),
});

export const savedSearchSchema = z.object({
  conditions: shopSearchConditionsSchema,
  result: z.object({
    total: z.number().int().nonnegative(),
    shops: z.array(
      z.object({
        card: shopCardViewSchema,
        budgetMin: z.number().nullable(),
        capacity: z.number().nullable(),
      }),
    ),
  }),
  sortOrder: z.enum(sortOrders),
  visibleCount: z.number().int().positive(),
});

export type SavedSearch = z.infer<typeof savedSearchSchema>;
