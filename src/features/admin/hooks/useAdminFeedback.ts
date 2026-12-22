import { createContext, useContext } from "react";

type AdminFeedback = {
  message: string | null;
  showMessage: (message: string) => void;
};

// 締切・再開・決定の完了の表示（画面上部）。操作したボタンが画面の更新で消えても表示を残すため、画面全体で持つ
export const AdminFeedbackContext = createContext<AdminFeedback>({
  message: null,
  showMessage: () => {},
});

export function useAdminFeedback(): AdminFeedback {
  return useContext(AdminFeedbackContext);
}
