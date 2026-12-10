-- Guests in one wedding may share an email address (e.g. a couple with one inbox),
-- so drop the per-wedding uniqueness. A plain lookup index keeps self-fill duplicate checks fast.
DROP INDEX IF EXISTS "Guest_weddingId_email_key";
CREATE INDEX IF NOT EXISTS "Guest_weddingId_email_idx" ON "Guest"("weddingId", "email");
