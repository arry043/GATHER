-- CreateTable
CREATE TABLE "digital_tickets" (
    "id" UUID NOT NULL,
    "registration_id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "ticket_reference" TEXT NOT NULL,
    "qr_token_hash" TEXT NOT NULL,
    "access_token_hash" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "digital_tickets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "check_in_records" (
    "id" UUID NOT NULL,
    "registration_id" UUID NOT NULL,
    "digital_ticket_id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "staff_user_id" UUID NOT NULL,
    "staff_name" TEXT NOT NULL,
    "method" TEXT NOT NULL DEFAULT 'MANUAL_REF',
    "checked_in_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "check_in_records_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "digital_tickets_registration_id_key" ON "digital_tickets"("registration_id");

-- CreateIndex
CREATE UNIQUE INDEX "digital_tickets_ticket_reference_key" ON "digital_tickets"("ticket_reference");

-- CreateIndex
CREATE UNIQUE INDEX "digital_tickets_qr_token_hash_key" ON "digital_tickets"("qr_token_hash");

-- CreateIndex
CREATE UNIQUE INDEX "digital_tickets_access_token_hash_key" ON "digital_tickets"("access_token_hash");

-- CreateIndex
CREATE INDEX "digital_tickets_event_id_idx" ON "digital_tickets"("event_id");

-- CreateIndex
CREATE UNIQUE INDEX "check_in_records_registration_id_key" ON "check_in_records"("registration_id");

-- CreateIndex
CREATE UNIQUE INDEX "check_in_records_digital_ticket_id_key" ON "check_in_records"("digital_ticket_id");

-- CreateIndex
CREATE INDEX "check_in_records_event_id_checked_in_at_idx" ON "check_in_records"("event_id", "checked_in_at");

-- AddForeignKey
ALTER TABLE "digital_tickets" ADD CONSTRAINT "digital_tickets_registration_id_fkey" FOREIGN KEY ("registration_id") REFERENCES "registrations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "check_in_records" ADD CONSTRAINT "check_in_records_registration_id_fkey" FOREIGN KEY ("registration_id") REFERENCES "registrations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "check_in_records" ADD CONSTRAINT "check_in_records_digital_ticket_id_fkey" FOREIGN KEY ("digital_ticket_id") REFERENCES "digital_tickets"("id") ON DELETE CASCADE ON UPDATE CASCADE;
