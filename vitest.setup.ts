import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Vitestのグローバル機能を使っていないため、React Testing Library の後片付けが自動で行われない。
// テストごとに描画結果を破棄し、前のテストの表示が次のテストに残らないようにする。
afterEach(() => {
  cleanup();
});

// jsdom には ResizeObserver がない。Radix の部品（フォーム内の Checkbox など）が要素の大きさの監視に使うため、
// テスト環境に限り何もしない代替を用意する（実ブラウザには標準で存在する）
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub;
