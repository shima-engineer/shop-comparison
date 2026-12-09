import { z } from "zod";
import { shopIdSchema } from "@/features/shop/schema";

export const TITLE_MAX_LENGTH = 30;
export const MIN_PARTICIPANTS = 2;
export const MAX_PARTICIPANTS = 30;
const PARTICIPANTS_MESSAGE = `${MIN_PARTICIPANTS}〜${MAX_PARTICIPANTS}人で入力してください`;

// 投票ページの設定（SP4）。画面（React Hook Form）とサーバー（createPoll）で共用する
export const pollSettingsSchema = z.object({
  // 30文字を超える入力は画面側で止めるため、ここでは上限の保証のみ
  title: z.string().trim().max(TITLE_MAX_LENGTH),
  // 任意。整数のみ受け付け、「2.5」「1」「31」はエラーにする（AC4-2）
  expectedParticipants: z
    .string()
    .trim()
    .refine(
      (value) =>
        value === "" ||
        (/^\d+$/.test(value) &&
          Number(value) >= MIN_PARTICIPANTS &&
          Number(value) <= MAX_PARTICIPANTS),
      PARTICIPANTS_MESSAGE,
    )
    .transform((value) => (value === "" ? null : Number(value))),
});

export type PollSettingsInput = z.input<typeof pollSettingsSchema>;
export type PollSettings = z.output<typeof pollSettingsSchema>;

export const defaultPollSettings: PollSettingsInput = {
  title: "",
  expectedParticipants: "",
};

// 作成の Server Action が受け取る値。候補は選んだ順の店舗ID（2〜5件、重複なし）
export const createPollInputSchema = pollSettingsSchema.extend({
  shopIds: z
    .array(shopIdSchema)
    .min(2)
    .max(5)
    .refine((ids) => new Set(ids).size === ids.length),
});

// 投票ID（base64url の22文字。src/server/auth/tokens.ts）。URL・ブラウザ保存の値は外部入力として検証する
export const pollIdSchema = z.string().regex(/^[A-Za-z0-9_-]{22}$/);
