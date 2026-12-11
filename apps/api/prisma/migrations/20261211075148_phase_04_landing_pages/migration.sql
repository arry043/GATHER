-- CreateEnum
CREATE TYPE "LandingPageTemplate" AS ENUM ('EDITORIAL', 'CONFERENCE', 'CREATIVE');

-- CreateEnum
CREATE TYPE "LandingPageSectionType" AS ENUM ('HERO', 'OVERVIEW', 'ABOUT', 'SPEAKERS', 'SCHEDULE', 'VENUE', 'ONLINE_INFO', 'SPONSORS', 'GALLERY', 'FAQ', 'CONTACT', 'CTA', 'FOOTER');

-- CreateTable
CREATE TABLE "landing_pages" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "template" "LandingPageTemplate" NOT NULL DEFAULT 'EDITORIAL',
    "theme" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "landing_pages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "landing_page_sections" (
    "id" UUID NOT NULL,
    "landing_page_id" UUID NOT NULL,
    "type" "LandingPageSectionType" NOT NULL,
    "order" INTEGER NOT NULL,
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "content" JSONB NOT NULL,
    "appearance" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "landing_page_sections_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "landing_pages_event_id_key" ON "landing_pages"("event_id");

-- CreateIndex
CREATE INDEX "landing_pages_organization_id_idx" ON "landing_pages"("organization_id");

-- CreateIndex
CREATE INDEX "landing_page_sections_landing_page_id_order_idx" ON "landing_page_sections"("landing_page_id", "order");

-- AddForeignKey
ALTER TABLE "landing_pages" ADD CONSTRAINT "landing_pages_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "landing_page_sections" ADD CONSTRAINT "landing_page_sections_landing_page_id_fkey" FOREIGN KEY ("landing_page_id") REFERENCES "landing_pages"("id") ON DELETE CASCADE ON UPDATE CASCADE;
