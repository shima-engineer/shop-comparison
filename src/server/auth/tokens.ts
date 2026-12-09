import "server-only";
import { createHash, createHmac, randomBytes } from "node:crypto";

// トークンの方式は tech-stack.md T3・README（ログイン不要の仕組み）を正とする

// 参加者用URLの投票ID（128bit。base64urlで22文字）
export function generatePollId(): string {
  return randomBytes(16).toString("base64url");
}

// 管理トークン・回答者トークン（256bit。base64urlで43文字）。投票IDとは無関係に生成する
export function generateToken(): string {
  return randomBytes(32).toString("base64url");
}

// トークンは256bitのランダム値で総当たりできないため、ソルトなしのSHA-256で保存する（database.md 7章）
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

// IPアドレスは値の種類が少なく推測できるため、秘密値付きのHMAC-SHA256にする（database.md 7章）
export function hashIpAddress(ipAddress: string, secret: string): string {
  return createHmac("sha256", secret).update(ipAddress).digest("hex");
}
