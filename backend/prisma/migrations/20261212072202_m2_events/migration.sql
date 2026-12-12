-- CreateEnum
CREATE TYPE "event_category" AS ENUM ('CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE', 'OTHER');

-- CreateTable
CREATE TABLE "events" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "venue" TEXT NOT NULL,
    "category" "event_category" NOT NULL,
    "date_time" TIMESTAMPTZ(3) NOT NULL,
    "ticket_price" DECIMAL(10,2) NOT NULL,
    "total_seats" INTEGER NOT NULL,
    "seats_available" INTEGER NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "events_code_uq" ON "events"("code");

-- CreateIndex
CREATE INDEX "events_date_time_idx" ON "events"("date_time");

-- CreateIndex
CREATE INDEX "events_deleted_at_idx" ON "events"("deleted_at");

-- CreateIndex
CREATE INDEX "events_category_idx" ON "events"("category");


-- Safeguards: normalized code, non-blank text, non-negative price, seat bounds
ALTER TABLE "events"
  ADD CONSTRAINT "events_code_norm_chk" CHECK ("code" = upper(btrim("code")) AND char_length("code") BETWEEN 1 AND 32),
  ADD CONSTRAINT "events_text_chk" CHECK (char_length(btrim("name")) > 0 AND char_length(btrim("venue")) > 0),
  ADD CONSTRAINT "events_price_chk" CHECK ("ticket_price" >= 0),
  ADD CONSTRAINT "events_seats_chk" CHECK ("total_seats" BETWEEN 0 AND 1000000 AND "seats_available" BETWEEN 0 AND "total_seats");
