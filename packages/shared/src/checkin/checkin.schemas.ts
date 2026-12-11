import { z } from 'zod';

export type CheckInOutcome =
  'VALID' | 'CHECKED_IN' | 'ALREADY_CHECKED_IN' | 'CANCELLED' | 'EVENT_MISMATCH' | 'INVALID';

export const verifyCheckInSchema = z.object({
  code: z.string().trim().min(3, 'QR token or ticket reference is required').max(300),
});

export const performCheckInSchema = z.object({
  code: z.string().trim().min(3, 'QR token or ticket reference is required').max(300),
  method: z.enum(['QR_SCAN', 'MANUAL_REF', 'MANUAL_LIST']).default('MANUAL_REF'),
});

export type VerifyCheckInInput = z.infer<typeof verifyCheckInSchema>;
export type PerformCheckInInput = z.infer<typeof performCheckInSchema>;

export interface DigitalTicketDto {
  ticketReference: string;
  registrationReference: string;
  eventId: string;
  eventTitle: string;
  eventSlug: string;
  eventStartAt: string;
  eventEndAt: string;
  eventTimezone: string;
  venueSummary: string | null;
  onlinePlatform: string | null;
  organizationName: string;
  ticketName: string;
  quantity: number;
  participantName: string | null;
  status: 'CONFIRMED' | 'CANCELLED';
  checkedIn: boolean;
  checkedInAt: string | null;
  qrDataUrl: string;
  qrPayload: string;
}

export interface CheckInVerificationResultDto {
  outcome: CheckInOutcome;
  message: string;
  ticket?: {
    ticketReference: string;
    registrationReference: string;
    participantName: string | null;
    participantEmail: string | null;
    ticketName: string;
    quantity: number;
    checkedInAt: string | null;
    staffName: string | null;
  };
}

export interface AttendanceStatsDto {
  totalEligible: number;
  checkedInCount: number;
  pendingCount: number;
  attendanceRatePercent: number;
  recentCheckIns: Array<{
    id: string;
    ticketReference: string;
    registrationReference: string;
    participantName: string | null;
    ticketName: string;
    method: string;
    staffName: string | null;
    checkedInAt: string;
  }>;
}
