import { describe, expect, it } from "vitest";
import { countCharacters, normalizeNickname } from "./normalizeNickname";

describe("normalizeNickname（ニックネームの正規化）", () => {
  it("全角英数字・大文字小文字・前後の空白の違いは同じ名前とみなす", () => {
    expect(normalizeNickname("Ｔａｒｏ")).toBe("taro");
    expect(normalizeNickname(" taro ")).toBe("taro");
    expect(normalizeNickname("TARO")).toBe("taro");
  });

  it("連続する空白（全角を含む）は1つにする", () => {
    expect(normalizeNickname("たろう　 じろう")).toBe("たろう じろう");
  });

  it("ひらがなとカタカナは区別する", () => {
    expect(normalizeNickname("たろう")).not.toBe(normalizeNickname("タロウ"));
  });

  it("半角カタカナは全角カタカナと同じ名前とみなす", () => {
    expect(normalizeNickname("ﾀﾛｳ")).toBe("タロウ");
  });
});

describe("countCharacters（文字数）", () => {
  it("絵文字も1文字として数える", () => {
    expect(countCharacters("たろう🍣")).toBe(4);
  });
});
