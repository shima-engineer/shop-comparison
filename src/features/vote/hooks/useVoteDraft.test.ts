import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  clearVoteDraft,
  parseVoteDraft,
  saveVoteDraft,
  useVoteDraft,
} from "./useVoteDraft";

const POLL_A = "poll-id-0000000000000a";
const POLL_B = "poll-id-0000000000000b";

describe("useVoteDraft（投票の入力途中の保存と復元）", () => {
  afterEach(() => {
    localStorage.clear();
  });

  it("保存した入力途中の内容を読み込む", () => {
    saveVoteDraft(POLL_A, { timeBand: "EITHER", nickname: "たろう" });
    const { result } = renderHook(() => useVoteDraft(POLL_A));

    expect(result.current).toEqual({
      isLoaded: true,
      draft: { timeBand: "EITHER", nickname: "たろう" },
    });
  });

  it("投票ページごとに分けて保存する", () => {
    saveVoteDraft(POLL_A, { shopId: "J001" });
    const { result } = renderHook(() => useVoteDraft(POLL_B));

    expect(result.current).toEqual({ isLoaded: true, draft: null });
  });

  it("送信後に破棄すると、読み込んでも空になる", () => {
    saveVoteDraft(POLL_A, { shopId: "J001" });
    clearVoteDraft(POLL_A);
    const { result } = renderHook(() => useVoteDraft(POLL_A));

    expect(result.current).toEqual({ isLoaded: true, draft: null });
  });

  it("形式が違う保存値は使わない", () => {
    expect(parseVoteDraft("{")).toBeNull();
    expect(parseVoteDraft(JSON.stringify({ timeBand: "MORNING" }))).toBeNull();
    expect(parseVoteDraft(JSON.stringify({ shopId: "../x" }))).toBeNull();
    expect(parseVoteDraft(null)).toBeNull();
  });
});
