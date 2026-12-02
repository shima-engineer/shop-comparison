import { getDb } from "@/server/db";

// DB制約の検証用に、制約を満たす最小限の値を作る（実際のトークン生成は #13 で実装する）
export function pollId(seed: string): string {
  return seed.padEnd(22, "x").slice(0, 22);
}

export function hash64(seed: string): string {
  return seed.padEnd(64, "0").slice(0, 64);
}

export async function createPoll(
  seed: string,
  shopIds: string[] = ["J001", "J002"],
): Promise<string> {
  const id = pollId(seed);
  const now = new Date();
  await getDb().poll.create({
    data: {
      id,
      adminTokenHash: hash64(`admin-${seed}`),
      title: "テストの投票",
      expiresAt: new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000),
      candidates: {
        create: shopIds.map((shopId, index) => ({
          shopId,
          position: index + 1,
        })),
      },
    },
  });
  return id;
}

export async function createAnswer(
  pollIdValue: string,
  shopId: string,
  nickname: string,
  voterSeed: string = nickname,
): Promise<void> {
  await getDb().answer.create({
    data: {
      pollId: pollIdValue,
      shopId,
      nickname,
      nicknameNormalized: nickname,
      timeBand: "EITHER",
      voterTokenHash: hash64(`voter-${voterSeed}`),
    },
  });
}
