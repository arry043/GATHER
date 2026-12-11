-- CreateEnum
CREATE TYPE "RegistrationFieldType" AS ENUM ('SHORT_TEXT', 'LONG_TEXT', 'EMAIL', 'PHONE', 'NUMBER', 'SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'DROPDOWN', 'CHECKBOX', 'RADIO', 'DATE', 'TIME', 'FILE');

-- CreateTable
CREATE TABLE "registration_forms" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "title" TEXT NOT NULL DEFAULT 'Attendee registration',
    "description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "registration_forms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "registration_fields" (
    "id" UUID NOT NULL,
    "form_id" UUID NOT NULL,
    "type" "RegistrationFieldType" NOT NULL,
    "label" TEXT NOT NULL,
    "description" TEXT,
    "placeholder" TEXT,
    "required" BOOLEAN NOT NULL DEFAULT false,
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "default_value" TEXT,
    "position" INTEGER NOT NULL,
    "validation_rules" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "registration_fields_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "registration_field_options" (
    "id" UUID NOT NULL,
    "field_id" UUID NOT NULL,
    "label" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "registration_field_options_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "uploaded_registration_files" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "url" TEXT NOT NULL,
    "public_id" TEXT NOT NULL,
    "original_name" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "uploaded_registration_files_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "registration_forms_event_id_key" ON "registration_forms"("event_id");

-- CreateIndex
CREATE INDEX "registration_forms_organization_id_idx" ON "registration_forms"("organization_id");

-- CreateIndex
CREATE INDEX "registration_fields_form_id_position_idx" ON "registration_fields"("form_id", "position");

-- CreateIndex
CREATE INDEX "registration_field_options_field_id_position_idx" ON "registration_field_options"("field_id", "position");

-- CreateIndex
CREATE INDEX "uploaded_registration_files_event_id_idx" ON "uploaded_registration_files"("event_id");

-- AddForeignKey
ALTER TABLE "registration_forms" ADD CONSTRAINT "registration_forms_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registration_fields" ADD CONSTRAINT "registration_fields_form_id_fkey" FOREIGN KEY ("form_id") REFERENCES "registration_forms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registration_field_options" ADD CONSTRAINT "registration_field_options_field_id_fkey" FOREIGN KEY ("field_id") REFERENCES "registration_fields"("id") ON DELETE CASCADE ON UPDATE CASCADE;
