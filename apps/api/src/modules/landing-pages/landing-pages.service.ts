import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import {
  SECTION_REGISTRY,
  TEMPLATE_PRESETS,
  type CreateSectionInput,
  type LandingPageDto,
  type LandingPageSectionDto,
  type LandingPageSectionType,
  type LandingPageTemplate,
  type LandingPageTheme,
  type ReorderSectionsInput,
  type SectionAppearance,
  type SectionContent,
  type UpdateLandingPageInput,
  type UpdateSectionInput,
} from '@gather/shared';
import { PrismaService } from '../../database/prisma.service';
import { EventsService } from '../events/events.service';

@Injectable()
export class LandingPagesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventsService: EventsService,
  ) {}

  private serializeSection(section: {
    id: string;
    landingPageId: string;
    type: LandingPageSectionType;
    order: number;
    visible: boolean;
    content: Prisma.JsonValue;
    appearance: Prisma.JsonValue;
    createdAt: Date;
    updatedAt: Date;
  }): LandingPageSectionDto {
    return {
      id: section.id,
      landingPageId: section.landingPageId,
      type: section.type,
      order: section.order,
      visible: section.visible,
      content: section.content as SectionContent,
      appearance: section.appearance as SectionAppearance,
      createdAt: section.createdAt.toISOString(),
      updatedAt: section.updatedAt.toISOString(),
    };
  }

  private serializePage(
    page: Prisma.LandingPageGetPayload<{
      include: { sections: true };
    }>,
  ): LandingPageDto {
    return {
      id: page.id,
      eventId: page.eventId,
      organizationId: page.organizationId,
      template: page.template,
      theme: page.theme as LandingPageTheme,
      sections: page.sections
        .slice()
        .sort((a, b) => a.order - b.order)
        .map((s) => this.serializeSection(s)),
      createdAt: page.createdAt.toISOString(),
      updatedAt: page.updatedAt.toISOString(),
    };
  }

  private buildInitialSectionsForTemplate(
    template: LandingPageTemplate,
    event: {
      title: string;
      shortDescription: string | null;
      fullDescription: string | null;
      venueName: string | null;
      venueCity: string | null;
      contactEmail: string | null;
    },
  ) {
    const preset = TEMPLATE_PRESETS[template];
    return preset.sections.map((type, index) => {
      const def = SECTION_REGISTRY[type];
      const content: SectionContent = { ...def.defaultContent };

      if (type === 'HERO') {
        content.heading = event.title;
        if (event.shortDescription) {
          content.subheading = event.shortDescription;
        }
      } else if (type === 'ABOUT' && event.fullDescription) {
        content.body = event.fullDescription;
      } else if (type === 'VENUE' && (event.venueName || event.venueCity)) {
        content.heading = event.venueName ?? 'Event Venue';
        content.subheading = [event.venueName, event.venueCity].filter(Boolean).join(', ');
      } else if (type === 'CONTACT' && event.contactEmail) {
        content.email = event.contactEmail;
      }

      return {
        type,
        order: index,
        visible: true,
        content: content as Prisma.InputJsonValue,
        appearance: def.defaultAppearance as Prisma.InputJsonValue,
      };
    });
  }

  private async verifyOrgEvent(organizationId: string, eventId: string) {
    const event = await this.prisma.event.findFirst({
      where: { id: eventId, organizationId },
    });
    if (!event) {
      throw new NotFoundException('Event not found');
    }
    return event;
  }

  async getOrCreate(organizationId: string, eventId: string): Promise<LandingPageDto> {
    const event = await this.verifyOrgEvent(organizationId, eventId);

    const existing = await this.prisma.landingPage.findUnique({
      where: { eventId: event.id },
      include: { sections: { orderBy: { order: 'asc' } } },
    });

    if (existing) {
      return this.serializePage(existing);
    }

    const template: LandingPageTemplate = 'EDITORIAL';
    const preset = TEMPLATE_PRESETS[template];
    const initialSections = this.buildInitialSectionsForTemplate(template, event);

    const created = await this.prisma.landingPage.create({
      data: {
        eventId: event.id,
        organizationId,
        template,
        theme: preset.theme as Prisma.InputJsonValue,
        sections: {
          create: initialSections,
        },
      },
      include: { sections: { orderBy: { order: 'asc' } } },
    });

    return this.serializePage(created);
  }

  async updateLandingPage(
    organizationId: string,
    eventId: string,
    input: UpdateLandingPageInput,
  ): Promise<LandingPageDto> {
    const event = await this.verifyOrgEvent(organizationId, eventId);
    const current = await this.getOrCreate(organizationId, eventId);

    const nextTemplate = input.template ?? current.template;
    const nextTheme = input.theme ?? current.theme;

    const updated = await this.prisma.$transaction(async (tx) => {
      if (input.applyTemplatePreset && input.template) {
        const previousByType = new Map<LandingPageSectionType, SectionContent>();
        for (const prevSec of current.sections) {
          if (!previousByType.has(prevSec.type)) {
            previousByType.set(prevSec.type, prevSec.content);
          }
        }

        await tx.landingPageSection.deleteMany({
          where: { landingPageId: current.id },
        });
        const newSections = this.buildInitialSectionsForTemplate(nextTemplate, event).map((sec) => {
          const preserved = previousByType.get(sec.type);
          return preserved
            ? { ...sec, content: preserved as unknown as Prisma.InputJsonValue }
            : sec;
        });
        await tx.landingPageSection.createMany({
          data: newSections.map((s) => ({
            ...s,
            landingPageId: current.id,
          })),
        });
      }

      return tx.landingPage.update({
        where: { id: current.id },
        data: {
          template: nextTemplate,
          theme: (input.applyTemplatePreset && input.template
            ? TEMPLATE_PRESETS[nextTemplate].theme
            : nextTheme) as Prisma.InputJsonValue,
        },
        include: { sections: { orderBy: { order: 'asc' } } },
      });
    });

    return this.serializePage(updated);
  }

  async addSection(
    organizationId: string,
    eventId: string,
    input: CreateSectionInput,
  ): Promise<LandingPageDto> {
    const page = await this.getOrCreate(organizationId, eventId);
    const def = SECTION_REGISTRY[input.type];

    const content: SectionContent = {
      ...def.defaultContent,
      ...(input.content ?? {}),
    };
    const appearance: SectionAppearance = {
      ...def.defaultAppearance,
      ...(input.appearance ?? {}),
    };

    await this.prisma.landingPageSection.create({
      data: {
        landingPageId: page.id,
        type: input.type,
        order: page.sections.length,
        visible: input.visible ?? true,
        content: content as Prisma.InputJsonValue,
        appearance: appearance as Prisma.InputJsonValue,
      },
    });

    return this.getOrCreate(organizationId, eventId);
  }

  async updateSection(
    organizationId: string,
    eventId: string,
    sectionId: string,
    input: UpdateSectionInput,
  ): Promise<LandingPageDto> {
    const page = await this.getOrCreate(organizationId, eventId);
    const existing = page.sections.find((s) => s.id === sectionId);
    if (!existing) {
      throw new NotFoundException('Section not found');
    }

    const nextContent = input.content
      ? { ...existing.content, ...input.content }
      : existing.content;
    const nextAppearance = input.appearance
      ? { ...existing.appearance, ...input.appearance }
      : existing.appearance;

    await this.prisma.landingPageSection.update({
      where: { id: existing.id },
      data: {
        ...(input.visible !== undefined ? { visible: input.visible } : {}),
        content: nextContent as Prisma.InputJsonValue,
        appearance: nextAppearance as Prisma.InputJsonValue,
      },
    });

    return this.getOrCreate(organizationId, eventId);
  }

  async duplicateSection(
    organizationId: string,
    eventId: string,
    sectionId: string,
  ): Promise<LandingPageDto> {
    const page = await this.getOrCreate(organizationId, eventId);
    const index = page.sections.findIndex((s) => s.id === sectionId);
    if (index === -1) {
      throw new NotFoundException('Section not found');
    }

    const source = page.sections[index]!;

    await this.prisma.$transaction(async (tx) => {
      // Shift subsequent sections down
      for (let i = page.sections.length - 1; i > index; i--) {
        const s = page.sections[i]!;
        await tx.landingPageSection.update({
          where: { id: s.id },
          data: { order: i + 1 },
        });
      }

      await tx.landingPageSection.create({
        data: {
          landingPageId: page.id,
          type: source.type,
          order: index + 1,
          visible: source.visible,
          content: source.content as Prisma.InputJsonValue,
          appearance: source.appearance as Prisma.InputJsonValue,
        },
      });
    });

    return this.getOrCreate(organizationId, eventId);
  }

  async deleteSection(
    organizationId: string,
    eventId: string,
    sectionId: string,
  ): Promise<LandingPageDto> {
    const page = await this.getOrCreate(organizationId, eventId);
    const existing = page.sections.find((s) => s.id === sectionId);
    if (!existing) {
      throw new NotFoundException('Section not found');
    }

    const remaining = page.sections.filter((s) => s.id !== sectionId);

    await this.prisma.$transaction(async (tx) => {
      await tx.landingPageSection.delete({ where: { id: existing.id } });
      for (let i = 0; i < remaining.length; i++) {
        const s = remaining[i]!;
        if (s.order !== i) {
          await tx.landingPageSection.update({
            where: { id: s.id },
            data: { order: i },
          });
        }
      }
    });

    return this.getOrCreate(organizationId, eventId);
  }

  async reorderSections(
    organizationId: string,
    eventId: string,
    input: ReorderSectionsInput,
  ): Promise<LandingPageDto> {
    const page = await this.getOrCreate(organizationId, eventId);
    const existingIds = new Set(page.sections.map((s) => s.id));

    if (
      input.sectionIds.length !== existingIds.size ||
      new Set(input.sectionIds).size !== existingIds.size ||
      input.sectionIds.some((id) => !existingIds.has(id))
    ) {
      throw new BadRequestException(
        'sectionIds must contain every section ID belonging to this landing page exactly once',
      );
    }

    await this.prisma.$transaction(
      input.sectionIds.map((id, index) =>
        this.prisma.landingPageSection.update({
          where: { id },
          data: { order: index },
        }),
      ),
    );

    return this.getOrCreate(organizationId, eventId);
  }

  async getPublicLandingPageBySlug(slug: string) {
    const event = await this.eventsService.getPublicEventBySlug(slug);

    const page = await this.prisma.landingPage.findUnique({
      where: { eventId: event.id },
      include: {
        sections: {
          where: { visible: true },
          orderBy: { order: 'asc' },
        },
      },
    });

    if (!page) {
      const preset = TEMPLATE_PRESETS.EDITORIAL;
      const fallbackSections = this.buildInitialSectionsForTemplate('EDITORIAL', event).map(
        (s, index) => ({
          id: `default-${index}`,
          landingPageId: 'default',
          type: s.type,
          order: index,
          visible: true,
          content: s.content as unknown as SectionContent,
          appearance: s.appearance as unknown as SectionAppearance,
          createdAt: event.createdAt,
          updatedAt: event.updatedAt,
        }),
      );

      return {
        event,
        landingPage: {
          id: 'default',
          eventId: event.id,
          organizationId: event.organizationId,
          template: 'EDITORIAL' as LandingPageTemplate,
          theme: preset.theme,
          sections: fallbackSections,
          createdAt: event.createdAt,
          updatedAt: event.updatedAt,
        },
      };
    }

    return {
      event,
      landingPage: this.serializePage(page),
    };
  }
}
