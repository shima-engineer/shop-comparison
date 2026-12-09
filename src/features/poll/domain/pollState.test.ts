import { describe, expect, it } from "vitest";
import { answerCountText, toPollState } from "./pollState";

describe("toPollState（投票ページの状態）", () => {
  it("決定店があれば、受付状態に関わらず決定済み", () => {
    expect(toPollState("CLOSED", "MOCK000001")).toBe("decided");
    expect(toPollState("OPEN", "MOCK000001")).toBe("decided");
  });

  it("決定店がなければ受付中・締切", () => {
    expect(toPollState("OPEN", null)).toBe("open");
    expect(toPollState("CLOSED", null)).toBe("closed");
  });
});

describe("answerCountText（回答人数）", () => {
  it("参加予定人数があれば「回答 n/m人」", () => {
    expect(answerCountText(4, 6)).toBe("回答 4/6人");
  });

  it("参加予定人数が未入力なら「回答 n人」", () => {
    expect(answerCountText(0, null)).toBe("回答 0人");
  });
});
