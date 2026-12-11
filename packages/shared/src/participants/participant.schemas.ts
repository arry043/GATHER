import { z } from 'zod';

export const PARTICIPANT_SORT_FIELDS = [
  'submittedAt',
  'participantName',
  'participantEmail',
  'status',
  'referenceCode',
] as const;

export const listParticipantsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  eventId: z.string().uuid().optional(),
  ticketCategoryId: z.string().uuid().optional(),
  status: z.enum(['CONFIRMED', 'CANCELLED']).optional(),
  checkedIn: z.enum(['true', 'false']).optional(),
  search: z.string().trim().max(120).optional(),
  dateFrom: z.string().datetime().optional(),
  dateTo: z.string().datetime().optional(),
  sortBy: z.enum(PARTICIPANT_SORT_FIELDS).default('submittedAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export type ListParticipantsQuery = z.infer<typeof listParticipantsQuerySchema>;

export interface ParticipantListItemDto {
  id: string;
  referenceCode: string;
  eventId: string;
  eventTitle: string;
  ticketCategoryId: string;
  ticketName: string;
  quantity: number;
  participantName: string | null;
  participantEmail: string | null;
  participantPhone: string | null;
  status: 'CONFIRMED' | 'CANCELLED';
  checkedIn: boolean;
  checkedInAt: string | null;
  submittedAt: string;
}

export interface ParticipantDetailDto extends ParticipantListItemDto {
  responses: Array<{
    id: string;
    fieldId: string;
    fieldLabel: string;
    fieldType: string;
    value: unknown;
  }>;
  ticketReference: string | null;
  checkInHistory: Array<{
    id: string;
    action: string;
    staffName: string | null;
    createdAt: string;
  }>;
}

export const analyticsQuerySchema = z.object({
  eventId: z.string().uuid().optional(),
  granularity: z.enum(['day', 'week', 'month']).default('day'),
  dateFrom: z.string().datetime().optional(),
  dateTo: z.string().datetime().optional(),
});

export type AnalyticsQuery = z.infer<typeof analyticsQuerySchema>;

export interface AnalyticsSummaryDto {
  totalRegistrations: number;
  confirmedRegistrations: number;
  cancelledRegistrations: number;
  totalTicketsAllocated: number;
  totalCapacity: number | null;
  remainingCapacity: number | null;
  checkedInCount: number;
  attendanceRatePercent: number;
  ticketDistribution: Array<{
    ticketCategoryId: string;
    ticketName: string;
    eventTitle: string;
    quantityTotal: number;
    quantityRegistered: number;
    quantityRemaining: number;
    isSoldOut: boolean;
  }>;
  registrationsOverTime: Array<{
    bucket: string;
    registrations: number;
    tickets: number;
  }>;
}
