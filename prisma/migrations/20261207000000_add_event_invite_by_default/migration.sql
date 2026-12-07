-- AlterTable: events can pre-invite newly added guests
ALTER TABLE "Event" ADD COLUMN IF NOT EXISTS "inviteByDefault" BOOLEAN NOT NULL DEFAULT false;
