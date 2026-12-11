import { z } from 'zod';

export const TICKET_KINDS = ['FREE'] as const;
export type TicketKind = (typeof TICKET_KINDS)[number];

export type TicketAvailabilityState = 'UPCOMING' | 'OPEN' | 'SOLD_OUT' | 'CLOSED';

export type EventRegistrationAvailability =
  'UPCOMING' | 'OPEN' | 'CLOSING_SOON' | 'SOLD_OUT' | 'CLOSED' | 'CANCELLED' | 'COMPLETED';

export interface TicketCategoryDto {
  id: string;
  eventId: string;
  organizationId: string;
  name: string;
  description: string | null;
  kind: TicketKind;
  quantityTotal: number;
  quantityRegistered: number;
  quantityRemaining: number;
  maxPerOrder: number;
  registrationStartAt: string | null;
  registrationEndAt: string | null;
  isActive: boolean;
  position: number;
  availabilityState: TicketAvailabilityState;
  createdAt: string;
  updatedAt: string;
}

export interface EventCapacitySummaryDto {
  maxCapacity: number | null;
  totalRegistered: number;
  remainingEventCapacity: number | null;
  isEventSoldOut: boolean;
  registrationAvailability: EventRegistrationAvailability;
}

const ticketBaseSchema = z.object({
  name: z.string().trim().min(2, 'Ticket name must be at least 2 characters').max(120),
  description: z.string().trim().max(500).nullable().optional(),
  kind: z.enum(TICKET_KINDS).default('FREE'),
  quantityTotal: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(1000000),
  maxPerOrder: z.coerce.number().int().min(1).max(20).default(1),
  registrationStartAt: z.string().datetime().nullable().optional(),
  registrationEndAt: z.string().datetime().nullable().optional(),
  isActive: z.boolean().default(true),
  position: z.coerce.number().int().min(0).optional(),
});

export const createTicketSchema = ticketBaseSchema.superRefine((data, ctx) => {
  if (
    data.registrationStartAt &&
    data.registrationEndAt &&
    new Date(data.registrationEndAt) <= new Date(data.registrationStartAt)
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['registrationEndAt'],
      message: 'Registration end time must be after start time',
    });
  }
});

export const updateTicketSchema = ticketBaseSchema.partial().superRefine((data, ctx) => {
  if (
    data.registrationStartAt &&
    data.registrationEndAt &&
    new Date(data.registrationEndAt) <= new Date(data.registrationStartAt)
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['registrationEndAt'],
      message: 'Registration end time must be after start time',
    });
  }
});

export const updateEventCapacitySchema = z.object({
  maxCapacity: z.coerce.number().int().min(1).max(1000000).nullable(),
});

export type CreateTicketInput = z.infer<typeof createTicketSchema>;
export type UpdateTicketInput = z.infer<typeof updateTicketSchema>;
export type UpdateEventCapacityInput = z.infer<typeof updateEventCapacitySchema>;
