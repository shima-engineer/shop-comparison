import { describe, expect, it } from "vitest";
import { getDb } from "@/server/db";
import { createPoll } from "./fixtures";

const db = getDb();
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// 回答の登録・締切・決定で使う「投票ページの行ロック」が、同時の処理を順番に実行させることを確認する（database.md 6章、リスクR2）
describe("投票ページの行ロック（SELECT … FOR UPDATE）", () => {
  it("同じ投票ページをロックした2つ目のトランザクションは、1つ目の完了まで待たされる", async () => {
    const id = await createPoll("row-lock");
    const events: string[] = [];

    const first = db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM polls WHERE id = ${id} FOR UPDATE`;
      events.push("first:locked");
      await wait(500);
      await tx.poll.update({ where: { id }, data: { status: "CLOSED" } });
      events.push("first:done");
    });

    await wait(100);
    const second = db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM polls WHERE id = ${id} FOR UPDATE`;
      events.push("second:locked");
      const poll = await tx.poll.findUniqueOrThrow({ where: { id } });
      return poll.status;
    });

    const [, statusSeenBySecond] = await Promise.all([first, second]);

    expect(events).toEqual(["first:locked", "first:done", "second:locked"]);
    // 2つ目は1つ目の更新後の状態を読む（締切と同時の投票が通らないことの前提）
    expect(statusSeenBySecond).toBe("CLOSED");
  });

  it("別の投票ページのロックは互いに待たない", async () => {
    const a = await createPoll("lock-a");
    const b = await createPoll("lock-b");
    const events: string[] = [];

    const first = db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM polls WHERE id = ${a} FOR UPDATE`;
      await wait(500);
      events.push("a:done");
    });
    await wait(100);
    const second = db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM polls WHERE id = ${b} FOR UPDATE`;
      events.push("b:locked");
    });
    await Promise.all([first, second]);

    expect(events).toEqual(["b:locked", "a:done"]);
  });
});
