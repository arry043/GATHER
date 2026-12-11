export type SubscriptionStatus = 'ACTIVE' | 'TRIALING' | 'PAST_DUE' | 'CANCELLED';

export interface PlanDto {
  id: string;
  code: string;
  name: string;
  description: string | null;
  monthlyPriceCents: number;
  maxEvents: number;
  maxRegistrationsPerEvent: number;
  maxTeamMembers: number;
  maxStorageBytes: number;
  isDefault: boolean;
}

export interface OrganizationUsageSummary {
  eventsCount: number;
  teamMembersCount: number;
  storageBytes: number;
  totalRegistrationsCount: number;
}

export interface BillingHistoryItemDto {
  id: string;
  planCode: string;
  amountCents: number;
  currency: string;
  status: string;
  description: string;
  recordedAt: string;
}

export interface OrganizationSubscriptionDto {
  id: string;
  organizationId: string;
  status: SubscriptionStatus;
  trialEndsAt: string | null;
  currentPeriodStart: string;
  currentPeriodEnd: string | null;
  plan: PlanDto;
  usage: OrganizationUsageSummary;
  billingHistory: BillingHistoryItemDto[];
}
