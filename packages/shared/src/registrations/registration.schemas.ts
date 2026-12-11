import { z } from 'zod';
import type { FormResponseValue } from '../forms/form.schemas';

export const REGISTRATION_STATUSES = ['CONFIRMED', 'CANCELLED'] as const;
export type RegistrationStatus = (typeof REGISTRATION_STATUSES)[number];

const responseValueSchema: z.ZodType<FormResponseValue> = z.union([
  z.string(),
  z.array(z.string()),
  z.boolean(),
  z.null(),
]);

export const submitRegistrationSchema = z.object({
  ticketCategoryId: z.string().uuid('Valid ticket category is required'),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(20).default(1),
  idempotencyKey: z.string().trim().min(8, 'Idempotency key is required').max(128),
  responses: z.record(z.string(), responseValueSchema).default({}),
});

export type SubmitRegistrationInput = z.infer<typeof submitRegistrationSchema>;

export interface RegistrationConfirmationDto {
  registrationId: string;
  referenceCode: string;
  status: RegistrationStatus;
  eventId: string;
  eventTitle: string;
  eventSlug: string;
  eventStartAt: string;
  eventEndAt: string;
  eventTimezone: string;
  venueSummary: string | null;
  onlinePlatform: string | null;
  ticketName: string;
  quantity: number;
  participantName: string | null;
  participantEmail: string | null;
  submittedAt: string;
  ticketReference?: string;
  ticketAccessToken?: string;
  idempotentReplay?: boolean;
}
