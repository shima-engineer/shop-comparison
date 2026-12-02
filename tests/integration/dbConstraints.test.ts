import { describe, expect, it } from "vitest";
import { getDb } from "@/server/db";
import { createAnswer, createPoll, hash64, pollId } from "./fixtures";

const db = getDb();
const ninetyDaysLater = () => new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);

describe("polls のCHECK制約（database.md 3.2）", () => {
  it.each([
    ["タイトル30文字は登録できる", { title: "あ".repeat(30) }, true],
    ["タイトル31文字は登録できない", { title: "あ".repeat(31) }, false],
    ["タイトル空文字は登録できない", { title: "" }, false],
    ["参加予定人数2人は登録できる", { expectedParticipants: 2 }, true],
    ["参加予定人数30人は登録できる", { expectedParticipants: 30 }, true],
    ["参加予定人数1人は登録できない", { expectedParticipants: 1 }, false],
    ["参加予定人数31人は登録できない", { expectedParticipants: 31 }, false],
  ])("%s", async (_name, override, accepted) => {
    const create = db.poll.create({
      data: {
        id: pollId("check"),
        adminTokenHash: hash64("admin"),
        title: "テスト",
        expiresAt: ninetyDaysLater(),
        ...override,
      },
    });
    if (accepted) {
      await expect(create).resolves.toBeDefined();
    } else {
      await expect(create).rejects.toThrow();
    }
  });

  it("投票IDが22文字でなければ登録できない", async () => {
    await expect(
      db.poll.create({
        data: {
          id: "short",
          adminTokenHash: hash64("a"),
          title: "t",
          expiresAt: ninetyDaysLater(),
        },
      }),
    ).rejects.toThrow();
  });

  it("管理トークンのハッシュが64文字でなければ登録できない", async () => {
    await expect(
      db.poll.create({
        data: {
          id: pollId("p"),
          adminTokenHash: "abc",
          title: "t",
          expiresAt: ninetyDaysLater(),
        },
      }),
    ).rejects.toThrow();
  });

  it("有効期限が作成日時以前なら登録できない", async () => {
    await expect(
      db.poll.create({
        data: {
          id: pollId("p"),
          adminTokenHash: hash64("a"),
          title: "t",
          createdAt: new Date("2026-12-01T00:00:00Z"),
          expiresAt: new Date("2026-12-01T00:00:00Z"),
        },
      }),
    ).rejects.toThrow();
  });

  it("管理トークンのハッシュは重複して登録できない", async () => {
    await createPoll("first");
    await expect(
      db.poll.create({
        data: {
          id: pollId("second"),
          adminTokenHash: hash64("admin-first"),
          title: "t",
          expiresAt: ninetyDaysLater(),
        },
      }),
    ).rejects.toThrow();
  });
});

describe("poll_candidates の制約（database.md 3.3）", () => {
  it("同じ投票に同じ店舗を重複して登録できない", async () => {
    const id = await createPoll("dup-shop");
    await expect(
      db.pollCandidate.create({
        data: { pollId: id, shopId: "J001", position: 3 },
      }),
    ).rejects.toThrow();
  });

  it("同じ投票で表示順が重複できない", async () => {
    const id = await createPoll("dup-pos");
    await expect(
      db.pollCandidate.create({
        data: { pollId: id, shopId: "J003", position: 1 },
      }),
    ).rejects.toThrow();
  });

  it("表示順は1〜5のみ（境界値）", async () => {
    const id = await createPoll("pos", ["J001"]);
    await expect(
      db.pollCandidate.create({
        data: { pollId: id, shopId: "J005", position: 5 },
      }),
    ).resolves.toBeDefined();
    await expect(
      db.pollCandidate.create({
        data: { pollId: id, shopId: "J006", position: 6 },
      }),
    ).rejects.toThrow();
    await expect(
      db.pollCandidate.create({
        data: { pollId: id, shopId: "J000", position: 0 },
      }),
    ).rejects.toThrow();
  });
});

describe("answers の制約（database.md 3.4・6章）", () => {
  it("候補に含まれない店舗には投票できない（複合外部キー）", async () => {
    const id = await createPoll("not-candidate");
    await expect(createAnswer(id, "J999", "たろう")).rejects.toThrow();
  });

  it("別の投票ページの候補には投票できない（複合外部キー）", async () => {
    const a = await createPoll("poll-a", ["J001", "J002"]);
    await createPoll("poll-b", ["J777", "J888"]);
    await expect(createAnswer(a, "J777", "たろう")).rejects.toThrow();
  });

  it("同じ投票で正規化後のニックネームは重複できない", async () => {
    const id = await createPoll("dup-name");
    await createAnswer(id, "J001", "たろう", "v1");
    await expect(createAnswer(id, "J002", "たろう", "v2")).rejects.toThrow();
  });

  it("別の投票なら同じニックネームを使える", async () => {
    const a = await createPoll("name-a");
    const b = await createPoll("name-b");
    await createAnswer(a, "J001", "たろう", "v1");
    await expect(
      createAnswer(b, "J001", "たろう", "v2"),
    ).resolves.toBeUndefined();
  });

  it("同じ投票で回答者トークンのハッシュは重複できない", async () => {
    const id = await createPoll("dup-voter");
    await createAnswer(id, "J001", "たろう", "same");
    await expect(createAnswer(id, "J001", "はなこ", "same")).rejects.toThrow();
  });

  it("ニックネームは1〜10文字（境界値）", async () => {
    const id = await createPoll("nickname-len");
    await expect(
      createAnswer(id, "J001", "あ".repeat(10), "v10"),
    ).resolves.toBeUndefined();
    await expect(
      createAnswer(id, "J001", "あ".repeat(11), "v11"),
    ).rejects.toThrow();
  });
});

describe("poll_decisions の制約（database.md 3.5）", () => {
  it("候補に含まれない店舗には決定できない（複合外部キー）", async () => {
    const id = await createPoll("decide");
    await expect(
      db.pollDecision.create({ data: { pollId: id, shopId: "J999" } }),
    ).rejects.toThrow();
    await expect(
      db.pollDecision.create({ data: { pollId: id, shopId: "J001" } }),
    ).resolves.toBeDefined();
  });

  it("1つの投票につき決定は1件のみ", async () => {
    const id = await createPoll("decide-once");
    await db.pollDecision.create({ data: { pollId: id, shopId: "J001" } });
    await expect(
      db.pollDecision.create({ data: { pollId: id, shopId: "J002" } }),
    ).rejects.toThrow();
  });
});

describe("削除の連鎖（database.md 4章）", () => {
  it("投票ページを削除すると候補・回答・決定も削除される", async () => {
    const id = await createPoll("cascade");
    await createAnswer(id, "J001", "たろう");
    await db.pollDecision.create({ data: { pollId: id, shopId: "J001" } });

    await db.poll.delete({ where: { id } });

    const [candidates, answers, decisions] = await Promise.all([
      db.pollCandidate.count({ where: { pollId: id } }),
      db.answer.count({ where: { pollId: id } }),
      db.pollDecision.count({ where: { pollId: id } }),
    ]);
    expect({ candidates, answers, decisions }).toEqual({
      candidates: 0,
      answers: 0,
      decisions: 0,
    });
  });
});
