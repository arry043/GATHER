import { z } from 'zod';

export const EVENT_TYPES = ['ONLINE', 'OFFLINE', 'HYBRID'] as const;
export const EVENT_STATUSES = ['DRAFT', 'PUBLISHED', 'CANCELLED', 'COMPLETED', 'ARCHIVED'] as const;
export const EVENT_VISIBILITIES = ['PUBLIC', 'UNLISTED'] as const;

export type EventType = (typeof EVENT_TYPES)[number];
export type EventStatus = (typeof EVENT_STATUSES)[number];
export type EventVisibility = (typeof EVENT_VISIBILITIES)[number];

export interface EventMediaItem {
  id: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  caption: string | null;
  position: number;
  createdAt: string;
}

export interface EventDto {
  id: string;
  organizationId: string;
  organizationName?: string;
  organizationSlug?: string;
  title: string;
  slug: string;
  shortDescription: string | null;
  fullDescription: string | null;
  coverImageUrl: string | null;
  eventLogoUrl: string | null;
  promotionalVideoUrl: string | null;
  category: string | null;
  type: EventType;
  status: EventStatus;
  visibility: EventVisibility;
  venueName: string | null;
  venueAddress: string | null;
  venueCity: string | null;
  venueCountry: string | null;
  onlinePlatform: string | null;
  onlineUrl: string | null;
  onlineInstructions: string | null;
  startAt: string;
  endAt: string;
  timezone: string;
  organizerName: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  registrationOpen: boolean;
  registrationStartAt: string | null;
  registrationEndAt: string | null;
  publishedAt: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
  completedAt: string | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
  media?: EventMediaItem[];
}

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const eventBaseObject = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(160),
  slug: z
    .string()
    .trim()
    .min(3, 'Slug must be at least 3 characters')
    .max(100)
    .regex(slugRegex, 'Slug must be lowercase alphanumeric with hyphens')
    .optional(),
  shortDescription: z.string().trim().max(300).nullable().optional(),
  fullDescription: z.string().trim().max(10000).nullable().optional(),
  category: z.string().trim().max(80).nullable().optional(),
  type: z.enum(EVENT_TYPES).default('OFFLINE'),
  visibility: z.enum(EVENT_VISIBILITIES).default('PUBLIC'),
  venueName: z.string().trim().max(160).nullable().optional(),
  venueAddress: z.string().trim().max(240).nullable().optional(),
  venueCity: z.string().trim().max(100).nullable().optional(),
  venueCountry: z.string().trim().max(100).nullable().optional(),
  onlinePlatform: z.string().trim().max(100).nullable().optional(),
  onlineUrl: z
    .string()
    .trim()
    .url('Online URL must be a valid URL')
    .nullable()
    .optional()
    .or(z.literal('')),
  onlineInstructions: z.string().trim().max(1000).nullable().optional(),
  startAt: z.string().datetime({ message: 'Valid ISO start date/time is required' }),
  endAt: z.string().datetime({ message: 'Valid ISO end date/time is required' }),
  timezone: z.string().trim().min(2).max(80).default('UTC'),
  organizerName: z.string().trim().max(120).nullable().optional(),
  contactEmail: z
    .string()
    .trim()
    .email('Contact email must be valid')
    .nullable()
    .optional()
    .or(z.literal('')),
  contactPhone: z.string().trim().max(40).nullable().optional(),
  registrationOpen: z.boolean().default(true),
  registrationStartAt: z.string().datetime().nullable().optional(),
  registrationEndAt: z.string().datetime().nullable().optional(),
  eventLogoUrl: z
    .string()
    .trim()
    .url('Event logo URL must be a valid URL')
    .nullable()
    .optional()
    .or(z.literal('')),
  promotionalVideoUrl: z
    .string()
    .trim()
    .url('Promotional video URL must be a valid URL')
    .nullable()
    .optional()
    .or(z.literal('')),
});

export const createEventSchema = eventBaseObject.superRefine((data, ctx) => {
  if (new Date(data.endAt) <= new Date(data.startAt)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['endAt'],
      message: 'End date/time must be after start date/time',
    });
  }
});

export const updateEventSchema = eventBaseObject.partial().superRefine((data, ctx) => {
  if (data.startAt && data.endAt && new Date(data.endAt) <= new Date(data.startAt)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['endAt'],
      message: 'End date/time must be after start date/time',
    });
  }
});

export const cancelEventSchema = z.object({
  reason: z.string().trim().max(500).optional(),
});

export const listEventsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
  search: z.string().trim().max(120).optional(),
  status: z.enum(EVENT_STATUSES).optional(),
  type: z.enum(EVENT_TYPES).optional(),
  category: z.string().trim().max(80).optional(),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type CancelEventInput = z.infer<typeof cancelEventSchema>;
export type ListEventsQuery = z.infer<typeof listEventsQuerySchema>;
