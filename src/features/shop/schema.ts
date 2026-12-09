import { z } from "zod";

// ホットペッパーの店舗ID。英数字のみ（区切り文字などでAPIへの条件が変わらないようにする）
export const shopIdSchema = z.string().regex(/^[A-Za-z0-9]{1,20}$/);
