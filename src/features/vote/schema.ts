import { z } from "zod";
import { pollIdSchema } from "@/features/poll/schema";
import { shopIdSchema } from "@/features/shop/schema";
import { countCharacters } from "./domain/normalizeNickname";
import { timeBands } from "./domain/timeBands";

export const NICKNAME_MAX_LENGTH = 10;

// 投票の入力（SP6）。画面（React Hook Form）とサーバー（submitVote）で共用する
export const voteFormSchema = z.object({
  timeBand: z.enum(timeBands, { error: "時間帯を選んでください" }),
  shopId: z.string({ error: "お店を1つ選んでください" }).pipe(shopIdSchema),
  nickname: z
    .string()
    .trim()
    .refine((value) => value !== "", {
      error: "ニックネームを入力してください",
    })
    .refine((value) => countCharacters(value) <= NICKNAME_MAX_LENGTH, {
      error: `${NICKNAME_MAX_LENGTH}文字以内で入力してください`,
    }),
});

export type VoteFormInput = z.input<typeof voteFormSchema>;
export type VoteFormValues = z.output<typeof voteFormSchema>;

export const submitVoteInputSchema = voteFormSchema.extend({
  pollId: pollIdSchema,
});
