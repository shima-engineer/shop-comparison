import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import {
  clearCreatedPollMarker,
  markPollCreated,
} from "../hooks/useCreatedPollMarker";
import { CreatedPollGate } from "./CreatedPollGate";

const POLL_ID = "poll-id-0000000000000a";

function renderGate() {
  render(
    <CreatedPollGate
      pollId={POLL_ID}
      created={<p>作成完了画面</p>}
      fallback={<p>投票画面</p>}
    />,
  );
}

describe("CreatedPollGate（作成完了画面と投票画面の切り替え）", () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it("このタブで作成した投票ページなら作成完了画面を表示する", () => {
    markPollCreated(POLL_ID);
    renderGate();

    expect(screen.getByText("作成完了画面")).toBeInTheDocument();
    expect(screen.queryByText("投票画面")).not.toBeInTheDocument();
  });

  it("目印がない・別の投票ページの目印なら投票画面を表示する", () => {
    markPollCreated("poll-id-0000000000000b");
    renderGate();

    expect(screen.getByText("投票画面")).toBeInTheDocument();
    expect(screen.queryByText("作成完了画面")).not.toBeInTheDocument();
  });

  it("目印を消すと投票画面に切り替わる", () => {
    markPollCreated(POLL_ID);
    renderGate();

    act(() => clearCreatedPollMarker());

    expect(screen.getByText("投票画面")).toBeInTheDocument();
  });
});
