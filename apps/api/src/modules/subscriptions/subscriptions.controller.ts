import { Controller, Get, UseGuards } from '@nestjs/common';
import { CurrentAuth } from '../auth/auth.decorator';
import { SessionAuthGuard } from '../auth/auth.guard';
import type { AuthContext } from '../auth/auth.types';
import { OrgMemberGuard } from '../auth/org.guard';
import { SubscriptionsService } from './subscriptions.service';

@Controller('subscriptions')
export class SubscriptionsController {
  constructor(private readonly subscriptionsService: SubscriptionsService) {}

  @Get('plans')
  async listPlans() {
    const plans = await this.subscriptionsService.listPlans();
    return { plans };
  }

  @Get('me')
  @UseGuards(SessionAuthGuard, OrgMemberGuard)
  async getMySubscription(@CurrentAuth() auth: AuthContext) {
    const subscription = await this.subscriptionsService.getOrganizationSubscription(
      auth.activeOrganizationId!,
    );
    return { subscription };
  }
}
