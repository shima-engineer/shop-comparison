import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Vitestのグローバル機能を使っていないため、React Testing Library の後片付けが自動で行われない。
// テストごとに描画結果を破棄し、前のテストの表示が次のテストに残らないようにする。
afterEach(() => {
  cleanup();
});
