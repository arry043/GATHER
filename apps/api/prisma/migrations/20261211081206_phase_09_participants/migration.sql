-- AlterTable
ALTER TABLE "registrations" ADD COLUMN     "checked_in_at" TIMESTAMP(3),
ADD COLUMN     "participant_phone" TEXT;

-- CreateIndex
CREATE INDEX "registrations_organization_id_submitted_at_idx" ON "registrations"("organization_id", "submitted_at");
