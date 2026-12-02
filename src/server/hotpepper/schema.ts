import { z } from "zod";

// 空文字・空白のみは「値なし」として扱う
const optionalText = z
  .string()
  .optional()
  .transform((value) => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
  });

// 件数などの数値が文字列で返ることがあるため、数値に変換する（tech-stack.md T1 検証結果）
const optionalCount = z
  .union([z.number(), z.string()])
  .optional()
  .transform((value) => {
    if (value === undefined || value === "") return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  });

const imageSet = z.object({ l: optionalText }).optional();

export const rawShopSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  photo: z.object({ mobile: imageSet, pc: imageSet }).optional(),
  genre: z.object({ name: optionalText }).optional(),
  budget: z
    .object({ code: optionalText, name: optionalText, average: optionalText })
    .optional(),
  station_name: optionalText,
  address: optionalText,
  access: optionalText,
  capacity: optionalCount,
  non_smoking: optionalText,
  lunch: optionalText,
  course: optionalText,
  private_room: optionalText,
  free_drink: optionalText,
  open: optionalText,
  close: optionalText,
  urls: z.object({ pc: optionalText }).optional(),
});

export type RawShop = z.infer<typeof rawShopSchema>;

const apiErrorSchema = z.array(
  z.object({ code: z.union([z.number(), z.string()]), message: z.string() }),
);

export const gourmetResponseSchema = z.object({
  results: z.object({
    results_available: optionalCount,
    shop: z.array(rawShopSchema).optional(),
    error: apiErrorSchema.optional(),
  }),
});

const masterItemSchema = z.object({
  code: z.string().min(1),
  name: z.string().min(1),
});

export const middleAreaResponseSchema = z.object({
  results: z.object({
    middle_area: z.array(masterItemSchema).optional(),
    error: apiErrorSchema.optional(),
  }),
});

export const genreResponseSchema = z.object({
  results: z.object({
    genre: z.array(masterItemSchema).optional(),
    error: apiErrorSchema.optional(),
  }),
});

export const budgetResponseSchema = z.object({
  results: z.object({
    budget: z.array(masterItemSchema).optional(),
    error: apiErrorSchema.optional(),
  }),
});
