-- AlterTable
ALTER TABLE "bookings" ADD COLUMN     "idempotency_key" TEXT,
ADD COLUMN     "request_fingerprint" CHAR(64);

-- CreateIndex
CREATE UNIQUE INDEX "bookings_user_idem_uq" ON "bookings"("user_id", "idempotency_key");


-- Safeguards: idempotency key/fingerprint pair invariant and key length invariant
ALTER TABLE "bookings"
  ADD CONSTRAINT "bookings_idem_pair_chk" CHECK (("idempotency_key" IS NULL) = ("request_fingerprint" IS NULL)),
  ADD CONSTRAINT "bookings_idem_len_chk" CHECK ("idempotency_key" IS NULL OR char_length("idempotency_key") BETWEEN 8 AND 128);
