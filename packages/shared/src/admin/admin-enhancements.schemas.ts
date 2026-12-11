import { z } from 'zod';
import { ORG_ROLES } from '../auth/auth.schemas';

export const REPORT_REASONS = ['SPAM', 'INAPPROPRIATE', 'MISLEADING', 'OTHER'] as const;
export const REPORT_STATUSES = ['OPEN', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED'] as const;

export const createEventReportSchema = z.object({
  reporterEmail: z.string().trim().email('Valid email is required'),
  reason: z.enum(REPORT_REASONS),
  details: z.string().trim().min(10, 'Please provide at least 10 characters').max(2000),
});

export const resolveReportSchema = z.object({
  status: z.enum(['UNDER_REVIEW', 'RESOLVED', 'DISMISSED']),
  adminNotes: z.string().trim().max(2000).optional(),
});

export const moderateEventSchema = z.object({
  action: z.enum(['TAKE_DOWN', 'RESTORE']),
  reason: z.string().trim().min(3).max(500),
});

export const toggleOrgStatusSchema = z.object({
  isActive: z.boolean(),
});

export const inviteMemberSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  role: z.enum(ORG_ROLES).default('ORGANIZATION_MEMBER'),
});

export const updateMemberRoleSchema = z.object({
  role: z.enum(ORG_ROLES),
});

export const acceptInvitationSchema = z.object({
  token: z.string().trim().min(10, 'Invitation token is required'),
});

export const joinWaitlistSchema = z.object({
  ticketCategoryId: z.string().uuid().optional(),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
});

export const cancelRegistrationSchema = z.object({
  reason: z.string().trim().max(500).optional(),
});

export type CreateEventReportInput = z.infer<typeof createEventReportSchema>;
export type ResolveReportInput = z.infer<typeof resolveReportSchema>;
export type ModerateEventInput = z.infer<typeof moderateEventSchema>;
export type ToggleOrgStatusInput = z.infer<typeof toggleOrgStatusSchema>;
export type InviteMemberInput = z.infer<typeof inviteMemberSchema>;
export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>;
export type AcceptInvitationInput = z.infer<typeof acceptInvitationSchema>;
export type JoinWaitlistInput = z.infer<typeof joinWaitlistSchema>;
export type CancelRegistrationInput = z.infer<typeof cancelRegistrationSchema>;

export interface AdminDashboardDto {
  totalOrganizations: number;
  activeOrganizations: number;
  inactiveOrganizations: number;
  totalEvents: number;
  publishedEvents: number;
  draftEvents: number;
  cancelledEvents: number;
  totalRegistrations: number;
  openReports: number;
  recentActivity: Array<{
    id: string;
    actorEmail: string;
    action: string;
    targetType: string;
    targetId: string;
    createdAt: string;
  }>;
}
