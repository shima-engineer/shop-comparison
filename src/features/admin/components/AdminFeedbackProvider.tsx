"use client";

import { useMemo, useState, type ReactNode } from "react";
import { AdminFeedbackContext } from "../hooks/useAdminFeedback";

type Props = {
  children: ReactNode;
};

export function AdminFeedbackProvider({ children }: Props) {
  const [message, setMessage] = useState<string | null>(null);
  const value = useMemo(
    () => ({ message, showMessage: setMessage }),
    [message],
  );
  return <AdminFeedbackContext value={value}>{children}</AdminFeedbackContext>;
}
