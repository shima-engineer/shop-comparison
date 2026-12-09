// Server Actions の共通の結果形式（architecture.md 7章）。Server Actions は例外を投げず、この形式で返す。
export type ActionErrorCode =
  | "VALIDATION"
  | "NOT_FOUND"
  | "CLOSED"
  | "LIMIT_REACHED"
  | "NICKNAME_TAKEN"
  | "RATE_LIMITED"
  | "EXTERNAL_API"
  | "UNEXPECTED";

export type ActionError = {
  code: ActionErrorCode;
  message: string;
  fieldErrors?: Record<string, string[]>;
};

export type ActionResult<T> =
  { ok: true; data: T } | { ok: false; error: ActionError };
