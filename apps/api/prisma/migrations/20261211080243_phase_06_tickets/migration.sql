-- CreateEnum
CREATE TYPE "TicketKind" AS ENUM ('FREE');

-- AlterTable
ALTER TABLE "events" ADD COLUMN     "max_capacity" INTEGER,
ADD COLUMN     "registered_count" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "ticket_categories" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "kind" "TicketKind" NOT NULL DEFAULT 'FREE',
    "quantity_total" INTEGER NOT NULL,
    "quantity_registered" INTEGER NOT NULL DEFAULT 0,
    "max_per_order" INTEGER NOT NULL DEFAULT 1,
    "registration_start_at" TIMESTAMP(3),
    "registration_end_at" TIMESTAMP(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ticket_categories_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ticket_categories_event_id_position_idx" ON "ticket_categories"("event_id", "position");

-- CreateIndex
CREATE INDEX "ticket_categories_organization_id_idx" ON "ticket_categories"("organization_id");

-- AddForeignKey
ALTER TABLE "ticket_categories" ADD CONSTRAINT "ticket_categories_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Database-level capacity invariants
ALTER TABLE "events" ADD CONSTRAINT "events_registered_count_non_negative" CHECK ("registered_count" >= 0);
ALTER TABLE "events" ADD CONSTRAINT "events_capacity_not_exceeded" CHECK ("max_capacity" IS NULL OR "registered_count" <= "max_capacity");
ALTER TABLE "ticket_categories" ADD CONSTRAINT "ticket_categories_quantity_valid" CHECK ("quantity_total" > 0 AND "quantity_registered" >= 0 AND "quantity_registered" <= "quantity_total");
