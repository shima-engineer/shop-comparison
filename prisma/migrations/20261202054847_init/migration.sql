-- CreateEnum
CREATE TYPE "PollStatus" AS ENUM ('OPEN', 'CLOSED');

-- CreateEnum
CREATE TYPE "TimeBand" AS ENUM ('LUNCH_ONLY', 'PREFER_LUNCH', 'EITHER', 'PREFER_DINNER', 'DINNER_ONLY');

-- CreateEnum
CREATE TYPE "UsageEventType" AS ENUM ('POLL_CREATED', 'ANSWER_CREATED', 'POLL_DECIDED');

-- CreateTable
CREATE TABLE "polls" (
    "id" TEXT NOT NULL,
    "admin_token_hash" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "expected_participants" INTEGER,
    "status" "PollStatus" NOT NULL DEFAULT 'OPEN',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "polls_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "poll_candidates" (
    "poll_id" TEXT NOT NULL,
    "shop_id" TEXT NOT NULL,
    "position" SMALLINT NOT NULL,

    CONSTRAINT "poll_candidates_pkey" PRIMARY KEY ("poll_id","shop_id")
);

-- CreateTable
CREATE TABLE "answers" (
    "id" SERIAL NOT NULL,
    "poll_id" TEXT NOT NULL,
    "shop_id" TEXT NOT NULL,
    "nickname" TEXT NOT NULL,
    "nickname_normalized" TEXT NOT NULL,
    "time_band" "TimeBand" NOT NULL,
    "voter_token_hash" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "answers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "poll_decisions" (
    "poll_id" TEXT NOT NULL,
    "shop_id" TEXT NOT NULL,
    "decided_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "poll_decisions_pkey" PRIMARY KEY ("poll_id")
);

-- CreateTable
CREATE TABLE "poll_creation_logs" (
    "id" SERIAL NOT NULL,
    "ip_hash" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "poll_creation_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "usage_events" (
    "id" SERIAL NOT NULL,
    "type" "UsageEventType" NOT NULL,
    "occurred_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "usage_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "polls_admin_token_hash_key" ON "polls"("admin_token_hash");

-- CreateIndex
CREATE INDEX "polls_expires_at_idx" ON "polls"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "poll_candidates_poll_id_position_key" ON "poll_candidates"("poll_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "answers_poll_id_nickname_normalized_key" ON "answers"("poll_id", "nickname_normalized");

-- CreateIndex
CREATE UNIQUE INDEX "answers_poll_id_voter_token_hash_key" ON "answers"("poll_id", "voter_token_hash");

-- CreateIndex
CREATE INDEX "poll_creation_logs_ip_hash_created_at_idx" ON "poll_creation_logs"("ip_hash", "created_at");

-- AddForeignKey
ALTER TABLE "poll_candidates" ADD CONSTRAINT "poll_candidates_poll_id_fkey" FOREIGN KEY ("poll_id") REFERENCES "polls"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "answers" ADD CONSTRAINT "answers_poll_id_fkey" FOREIGN KEY ("poll_id") REFERENCES "polls"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "answers" ADD CONSTRAINT "answers_poll_id_shop_id_fkey" FOREIGN KEY ("poll_id", "shop_id") REFERENCES "poll_candidates"("poll_id", "shop_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "poll_decisions" ADD CONSTRAINT "poll_decisions_poll_id_fkey" FOREIGN KEY ("poll_id") REFERENCES "polls"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "poll_decisions" ADD CONSTRAINT "poll_decisions_poll_id_shop_id_fkey" FOREIGN KEY ("poll_id", "shop_id") REFERENCES "poll_candidates"("poll_id", "shop_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 手書き追加: Prismaのスキーマで表現できないCHECK制約（docs/database.md 3章・11章）
ALTER TABLE "polls" ADD CONSTRAINT "polls_id_length_check" CHECK (char_length("id") = 22);
ALTER TABLE "polls" ADD CONSTRAINT "polls_admin_token_hash_length_check" CHECK (char_length("admin_token_hash") = 64);
ALTER TABLE "polls" ADD CONSTRAINT "polls_title_length_check" CHECK (char_length("title") BETWEEN 1 AND 30);
ALTER TABLE "polls" ADD CONSTRAINT "polls_expected_participants_range_check" CHECK ("expected_participants" BETWEEN 2 AND 30);
ALTER TABLE "polls" ADD CONSTRAINT "polls_expires_after_created_check" CHECK ("expires_at" > "created_at");
ALTER TABLE "poll_candidates" ADD CONSTRAINT "poll_candidates_shop_id_length_check" CHECK (char_length("shop_id") BETWEEN 1 AND 20);
ALTER TABLE "poll_candidates" ADD CONSTRAINT "poll_candidates_position_range_check" CHECK ("position" BETWEEN 1 AND 5);
ALTER TABLE "answers" ADD CONSTRAINT "answers_nickname_length_check" CHECK (char_length("nickname") BETWEEN 1 AND 10);
ALTER TABLE "answers" ADD CONSTRAINT "answers_voter_token_hash_length_check" CHECK (char_length("voter_token_hash") = 64);
ALTER TABLE "poll_creation_logs" ADD CONSTRAINT "poll_creation_logs_ip_hash_length_check" CHECK (char_length("ip_hash") = 64);
