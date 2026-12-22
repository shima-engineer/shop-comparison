import { z } from "zod";
import { pollIdSchema } from "@/features/poll/schema";
import { shopIdSchema } from "@/features/shop/schema";
import { countCharacters } from "./domain/normalizeNickname";
import { timeBands } from "@/features/poll/domain/timeBands";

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

// 投票内容の変更（SP6）。変更できるのは時間帯とお店のみで、ニックネームは受け取らない
export const changeVoteFormSchema = voteFormSchema.pick({
  timeBand: true,
  shopId: true,
});

export type ChangeVoteFormInput = z.input<typeof changeVoteFormSchema>;
export type ChangeVoteFormValues = z.output<typeof changeVoteFormSchema>;

export const updateVoteInputSchema = changeVoteFormSchema.extend({
  pollId: pollIdSchema,
});

// ブラウザに一時保存する入力途中の内容（architecture.md 9章）。途中のため、どの項目も空でよい
export const voteDraftSchema = z.object({
  timeBand: z.enum(timeBands).optional(),
  shopId: shopIdSchema.optional(),
  nickname: z.string().max(100).optional(),
});

export type VoteDraft = z.infer<typeof voteDraftSchema>;
