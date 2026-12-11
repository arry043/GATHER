import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type {
  CancelEventInput,
  CreateEventInput,
  EventDto,
  ListEventsQuery,
  UpdateEventInput,
} from '@gather/shared';
import { generateOpaqueToken, slugify } from '../../common/crypto/crypto.util';
import { PrismaService } from '../../database/prisma.service';
import { StorageService } from '../storage/storage.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';

@Injectable()
export class EventsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storageService: StorageService,
    private readonly subscriptionsService: SubscriptionsService,
  ) {}

  private serializeEvent(
    event: Prisma.EventGetPayload<{
      include: {
        organization: { select: { name: true; slug: true } };
        media: true;
      };
    }>,
  ): EventDto {
    return {
      id: event.id,
      organizationId: event.organizationId,
      organizationName: event.organization.name,
      organizationSlug: event.organization.slug,
      title: event.title,
      slug: event.slug,
      shortDescription: event.shortDescription,
      fullDescription: event.fullDescription,
      coverImageUrl: event.coverImageUrl,
      eventLogoUrl: event.eventLogoUrl,
      promotionalVideoUrl: event.promotionalVideoUrl,
      category: event.category,
      type: event.type,
      status: event.status,
      visibility: event.visibility,
      venueName: event.venueName,
      venueAddress: event.venueAddress,
      venueCity: event.venueCity,
      venueCountry: event.venueCountry,
      onlinePlatform: event.onlinePlatform,
      onlineUrl: event.onlineUrl,
      onlineInstructions: event.onlineInstructions,
      startAt: event.startAt.toISOString(),
      endAt: event.endAt.toISOString(),
      timezone: event.timezone,
      organizerName: event.organizerName,
      contactEmail: event.contactEmail,
      contactPhone: event.contactPhone,
      registrationOpen: event.registrationOpen,
      registrationStartAt: event.registrationStartAt?.toISOString() ?? null,
      registrationEndAt: event.registrationEndAt?.toISOString() ?? null,
      publishedAt: event.publishedAt?.toISOString() ?? null,
      cancelledAt: event.cancelledAt?.toISOString() ?? null,
      cancellationReason: event.cancellationReason,
      completedAt: event.completedAt?.toISOString() ?? null,
      archivedAt: event.archivedAt?.toISOString() ?? null,
      createdAt: event.createdAt.toISOString(),
      updatedAt: event.updatedAt.toISOString(),
      media: event.media
        .slice()
        .sort((a, b) => a.position - b.position)
        .map((m) => ({
          id: m.id,
          url: m.url,
          mimeType: m.mimeType,
          sizeBytes: m.sizeBytes,
          caption: m.caption,
          position: m.position,
          createdAt: m.createdAt.toISOString(),
        })),
    };
  }

  private async buildUniqueSlug(
    title: string,
    requestedSlug?: string,
    excludeId?: string,
  ): Promise<string> {
    if (requestedSlug) {
      const conflict = await this.prisma.event.findFirst({
        where: {
          slug: requestedSlug,
          ...(excludeId ? { id: { not: excludeId } } : {}),
        },
        select: { id: true },
      });
      if (conflict) {
        throw new ConflictException('Event slug is already in use');
      }
      return requestedSlug;
    }

    const base = slugify(title) || 'event';
    const existing = await this.prisma.event.findUnique({
      where: { slug: base },
      select: { id: true },
    });
    if (!existing) return base;
    return `${base}-${generateOpaqueToken(3)}`;
  }

  private async findOrgEventOrThrow(organizationId: string, eventId: string) {
    const event = await this.prisma.event.findFirst({
      where: { id: eventId, organizationId },
      include: {
        organization: { select: { name: true, slug: true } },
        media: { orderBy: { position: 'asc' } },
      },
    });
    if (!event) {
      throw new NotFoundException('Event not found');
    }
    return event;
  }

  async create(organizationId: string, input: CreateEventInput): Promise<EventDto> {
    await this.subscriptionsService.assertCanCreateEvent(organizationId);
    const slug = await this.buildUniqueSlug(input.title, input.slug);

    const created = await this.prisma.event.create({
      data: {
        organizationId,
        title: input.title,
        slug,
        shortDescription: input.shortDescription ?? null,
        fullDescription: input.fullDescription ?? null,
        category: input.category ?? null,
        type: input.type,
        status: 'DRAFT',
        visibility: input.visibility,
        venueName: input.venueName ?? null,
        venueAddress: input.venueAddress ?? null,
        venueCity: input.venueCity ?? null,
        venueCountry: input.venueCountry ?? null,
        onlinePlatform: input.onlinePlatform ?? null,
        onlineUrl: input.onlineUrl || null,
        onlineInstructions: input.onlineInstructions ?? null,
        startAt: new Date(input.startAt),
        endAt: new Date(input.endAt),
        timezone: input.timezone,
        organizerName: input.organizerName ?? null,
        contactEmail: input.contactEmail || null,
        contactPhone: input.contactPhone ?? null,
        registrationOpen: input.registrationOpen,
        registrationStartAt: input.registrationStartAt ? new Date(input.registrationStartAt) : null,
        registrationEndAt: input.registrationEndAt ? new Date(input.registrationEndAt) : null,
        eventLogoUrl: input.eventLogoUrl || null,
        promotionalVideoUrl: input.promotionalVideoUrl || null,
      },
      include: {
        organization: { select: { name: true, slug: true } },
        media: true,
      },
    });

    return this.serializeEvent(created);
  }

  async list(organizationId: string, query: ListEventsQuery) {
    const where: Prisma.EventWhereInput = {
      organizationId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.type ? { type: query.type } : {}),
      ...(query.category ? { category: query.category } : {}),
      ...(query.search
        ? {
            OR: [
              { title: { contains: query.search, mode: 'insensitive' } },
              { shortDescription: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.event.count({ where }),
      this.prisma.event.findMany({
        where,
        include: {
          organization: { select: { name: true, slug: true } },
          media: { orderBy: { position: 'asc' } },
        },
        orderBy: [{ updatedAt: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    return {
      items: items.map((item) => this.serializeEvent(item)),
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }

  async getById(organizationId: string, eventId: string): Promise<EventDto> {
    const event = await this.findOrgEventOrThrow(organizationId, eventId);
    return this.serializeEvent(event);
  }

  async update(
    organizationId: string,
    eventId: string,
    input: UpdateEventInput,
  ): Promise<EventDto> {
    const existing = await this.findOrgEventOrThrow(organizationId, eventId);
    if (existing.status === 'CANCELLED') {
      throw new BadRequestException('Cancelled events cannot be edited');
    }

    const nextStartAt = input.startAt ? new Date(input.startAt) : existing.startAt;
    const nextEndAt = input.endAt ? new Date(input.endAt) : existing.endAt;
    if (nextEndAt <= nextStartAt) {
      throw new BadRequestException('End date/time must be after start date/time');
    }

    let nextSlug = existing.slug;
    if (input.slug && input.slug !== existing.slug) {
      nextSlug = await this.buildUniqueSlug(input.title ?? existing.title, input.slug, existing.id);
    }

    const updated = await this.prisma.event.update({
      where: { id: existing.id },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        slug: nextSlug,
        ...(input.shortDescription !== undefined
          ? { shortDescription: input.shortDescription }
          : {}),
        ...(input.fullDescription !== undefined ? { fullDescription: input.fullDescription } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.type !== undefined ? { type: input.type } : {}),
        ...(input.visibility !== undefined ? { visibility: input.visibility } : {}),
        ...(input.venueName !== undefined ? { venueName: input.venueName } : {}),
        ...(input.venueAddress !== undefined ? { venueAddress: input.venueAddress } : {}),
        ...(input.venueCity !== undefined ? { venueCity: input.venueCity } : {}),
        ...(input.venueCountry !== undefined ? { venueCountry: input.venueCountry } : {}),
        ...(input.onlinePlatform !== undefined ? { onlinePlatform: input.onlinePlatform } : {}),
        ...(input.onlineUrl !== undefined ? { onlineUrl: input.onlineUrl || null } : {}),
        ...(input.onlineInstructions !== undefined
          ? { onlineInstructions: input.onlineInstructions }
          : {}),
        startAt: nextStartAt,
        endAt: nextEndAt,
        ...(input.timezone !== undefined ? { timezone: input.timezone } : {}),
        ...(input.organizerName !== undefined ? { organizerName: input.organizerName } : {}),
        ...(input.contactEmail !== undefined ? { contactEmail: input.contactEmail || null } : {}),
        ...(input.contactPhone !== undefined ? { contactPhone: input.contactPhone } : {}),
        ...(input.registrationOpen !== undefined
          ? { registrationOpen: input.registrationOpen }
          : {}),
        ...(input.registrationStartAt !== undefined
          ? {
              registrationStartAt: input.registrationStartAt
                ? new Date(input.registrationStartAt)
                : null,
            }
          : {}),
        ...(input.registrationEndAt !== undefined
          ? {
              registrationEndAt: input.registrationEndAt ? new Date(input.registrationEndAt) : null,
            }
          : {}),
        ...(input.eventLogoUrl !== undefined ? { eventLogoUrl: input.eventLogoUrl || null } : {}),
        ...(input.promotionalVideoUrl !== undefined
          ? { promotionalVideoUrl: input.promotionalVideoUrl || null }
          : {}),
      },
      include: {
        organization: { select: { name: true, slug: true } },
        media: { orderBy: { position: 'asc' } },
      },
    });

    return this.serializeEvent(updated);
  }

  async publish(organizationId: string, eventId: string): Promise<EventDto> {
    const existing = await this.findOrgEventOrThrow(organizationId, eventId);
    if (existing.status === 'CANCELLED' || existing.status === 'ARCHIVED') {
      throw new BadRequestException('Cancelled or archived events cannot be published');
    }
    if (existing.status === 'PUBLISHED') {
      return this.serializeEvent(existing);
    }

    const updated = await this.prisma.event.update({
      where: { id: existing.id },
      data: {
        status: 'PUBLISHED',
        publishedAt: existing.publishedAt ?? new Date(),
      },
      include: {
        organization: { select: { name: true, slug: true } },
        media: { orderBy: { position: 'asc' } },
      },
    });

    return this.serializeEvent(updated);
  }

  async unpublish(organizationId: string, eventId: string): Promise<EventDto> {
    const existing = await this.findOrgEventOrThrow(organizationId, eventId);
    if (existing.status !== 'PUBLISHED') {
      throw new BadRequestException('Only published events can be returned to draft');
    }

    const updated = await this.prisma.event.update({
      where: { id: existing.id },
      data: { status: 'DRAFT' },
      include: {
        organization: { select: { name: true, slug: true } },
        media: { orderBy: { position: 'asc' } },
      },
    });

    return this.serializeEvent(updated);
  }

  async cancel(
    organizationId: string,
    eventId: string,
    input: CancelEventInput,
  ): Promise<EventDto> {
    const existing = await this.findOrgEventOrThrow(organizationId, eventId);
    if (existing.status === 'CANCELLED') {
      return this.serializeEvent(existing);
    }

    const updated = await this.prisma.event.update({
      where: { id: existing.id },
      data: {
        status: 'CANCELLED',
        cancelledAt: new Date(),
        cancellationReason: input.reason ?? null,
        registrationOpen: false,
      },
      include: {
        organization: { select: { name: true, slug: true } },
        media: { orderBy: { position: 'asc' } },
      },
    });

    return this.serializeEvent(updated);
  }

  async remove(organizationId: string, eventId: string): Promise<{ deleted: boolean }> {
    const existing = await this.findOrgEventOrThrow(organizationId, eventId);
    if (existing.status === 'PUBLISHED') {
      throw new BadRequestException('Unpublish or cancel a published event before deleting it');
    }

    await this.storageService.deleteImage(existing.coverImagePublicId);
    for (const item of existing.media) {
      await this.storageService.deleteImage(item.publicId);
    }

    await this.prisma.event.delete({ where: { id: existing.id } });
    return { deleted: true };
  }

  async uploadCover(
    organizationId: string,
    eventId: string,
    file: Express.Multer.File | undefined,
  ): Promise<EventDto> {
    const existing = await this.findOrgEventOrThrow(organizationId, eventId);
    const uploaded = await this.storageService.uploadImage(file, 'events');

    if (existing.coverImagePublicId) {
      await this.storageService.deleteImage(existing.coverImagePublicId);
    }

    const updated = await this.prisma.event.update({
      where: { id: existing.id },
      data: {
        coverImageUrl: uploaded.url,
        coverImagePublicId: uploaded.publicId,
      },
      include: {
        organization: { select: { name: true, slug: true } },
        media: { orderBy: { position: 'asc' } },
      },
    });

    return this.serializeEvent(updated);
  }

  async addMedia(
    organizationId: string,
    eventId: string,
    file: Express.Multer.File | undefined,
    caption?: string,
  ): Promise<EventDto> {
    const existing = await this.findOrgEventOrThrow(organizationId, eventId);
    const uploaded = await this.storageService.uploadImage(file, 'events');

    await this.prisma.eventMedia.create({
      data: {
        eventId: existing.id,
        organizationId,
        url: uploaded.url,
        publicId: uploaded.publicId,
        mimeType: uploaded.mimeType,
        sizeBytes: uploaded.sizeBytes,
        caption: caption ?? null,
        position: existing.media.length,
      },
    });

    return this.getById(organizationId, eventId);
  }

  async removeMedia(organizationId: string, eventId: string, mediaId: string): Promise<EventDto> {
    await this.findOrgEventOrThrow(organizationId, eventId);
    const media = await this.prisma.eventMedia.findFirst({
      where: { id: mediaId, eventId, organizationId },
    });
    if (!media) {
      throw new NotFoundException('Media item not found');
    }

    await this.storageService.deleteImage(media.publicId);
    await this.prisma.eventMedia.delete({ where: { id: media.id } });

    return this.getById(organizationId, eventId);
  }

  async listPublicEvents(query: ListEventsQuery) {
    const where: Prisma.EventWhereInput = {
      status: 'PUBLISHED',
      visibility: 'PUBLIC',
      ...(query.type ? { type: query.type } : {}),
      ...(query.category ? { category: query.category } : {}),
      ...(query.search
        ? {
            OR: [
              { title: { contains: query.search, mode: 'insensitive' } },
              { shortDescription: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.event.count({ where }),
      this.prisma.event.findMany({
        where,
        include: {
          organization: { select: { name: true, slug: true } },
          media: { orderBy: { position: 'asc' } },
        },
        orderBy: [{ startAt: 'asc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    return {
      items: items.map((item) => this.serializeEvent(item)),
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }

  async getPublicEventBySlug(slug: string): Promise<EventDto> {
    const event = await this.prisma.event.findFirst({
      where: {
        slug,
        status: 'PUBLISHED',
      },
      include: {
        organization: { select: { name: true, slug: true } },
        media: { orderBy: { position: 'asc' } },
      },
    });

    if (!event) {
      throw new NotFoundException('Published event not found');
    }

    return this.serializeEvent(event);
  }

  async complete(organizationId: string, eventId: string): Promise<EventDto> {
    const existing = await this.findOrgEventOrThrow(organizationId, eventId);
    if (existing.status === 'CANCELLED' || existing.status === 'ARCHIVED') {
      throw new BadRequestException('Cancelled or archived events cannot be marked completed');
    }
    const updated = await this.prisma.event.update({
      where: { id: existing.id },
      data: {
        status: 'COMPLETED',
        completedAt: existing.completedAt ?? new Date(),
        registrationOpen: false,
      },
      include: {
        organization: { select: { name: true, slug: true } },
        media: { orderBy: { position: 'asc' } },
      },
    });
    return this.serializeEvent(updated);
  }

  async archive(organizationId: string, eventId: string): Promise<EventDto> {
    const existing = await this.findOrgEventOrThrow(organizationId, eventId);
    if (existing.status === 'PUBLISHED') {
      throw new BadRequestException('Unpublish or complete a published event before archiving');
    }
    const updated = await this.prisma.event.update({
      where: { id: existing.id },
      data: {
        status: 'ARCHIVED',
        archivedAt: existing.archivedAt ?? new Date(),
        registrationOpen: false,
      },
      include: {
        organization: { select: { name: true, slug: true } },
        media: { orderBy: { position: 'asc' } },
      },
    });
    return this.serializeEvent(updated);
  }

  async closeRegistrations(organizationId: string, eventId: string): Promise<EventDto> {
    const existing = await this.findOrgEventOrThrow(organizationId, eventId);
    const updated = await this.prisma.event.update({
      where: { id: existing.id },
      data: { registrationOpen: false },
      include: {
        organization: { select: { name: true, slug: true } },
        media: { orderBy: { position: 'asc' } },
      },
    });
    return this.serializeEvent(updated);
  }

  async duplicate(organizationId: string, eventId: string): Promise<EventDto> {
    await this.subscriptionsService.assertCanCreateEvent(organizationId);
    const existing = await this.findOrgEventOrThrow(organizationId, eventId);
    const copyTitle = `${existing.title} (Copy)`;
    const copySlug = await this.buildUniqueSlug(copyTitle);

    const duplicated = await this.prisma.event.create({
      data: {
        organizationId,
        title: copyTitle,
        slug: copySlug,
        shortDescription: existing.shortDescription,
        fullDescription: existing.fullDescription,
        eventLogoUrl: existing.eventLogoUrl,
        promotionalVideoUrl: existing.promotionalVideoUrl,
        category: existing.category,
        type: existing.type,
        status: 'DRAFT',
        visibility: existing.visibility,
        venueName: existing.venueName,
        venueAddress: existing.venueAddress,
        venueCity: existing.venueCity,
        venueCountry: existing.venueCountry,
        onlinePlatform: existing.onlinePlatform,
        onlineUrl: existing.onlineUrl,
        onlineInstructions: existing.onlineInstructions,
        startAt: existing.startAt,
        endAt: existing.endAt,
        timezone: existing.timezone,
        organizerName: existing.organizerName,
        contactEmail: existing.contactEmail,
        contactPhone: existing.contactPhone,
        registrationOpen: true,
        registrationStartAt: existing.registrationStartAt,
        registrationEndAt: existing.registrationEndAt,
        maxCapacity: existing.maxCapacity,
      },
      include: {
        organization: { select: { name: true, slug: true } },
        media: { orderBy: { position: 'asc' } },
      },
    });

    return this.serializeEvent(duplicated);
  }
}
