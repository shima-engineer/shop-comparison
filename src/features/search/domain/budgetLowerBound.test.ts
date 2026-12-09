import { describe, expect, it } from "vitest";
import { budgetLowerBound } from "./budgetLowerBound";

describe("budgetLowerBound（予算区分の下限額）", () => {
  it.each([
    ["3001～4000円", 3001],
    ["20001～30000円", 20001],
    ["30001円～", 30001],
    ["～1000円", 0],
    ["~500円", 0],
  ])("「%s」の下限額は %i", (name, expected) => {
    expect(budgetLowerBound(name)).toBe(expected);
  });

  it.each([null, "", "予算不明"])("下限額が取れない「%s」は null", (name) => {
    expect(budgetLowerBound(name)).toBeNull();
  });
});
