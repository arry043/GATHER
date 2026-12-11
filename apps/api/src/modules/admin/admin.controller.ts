import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  moderateEventSchema,
  resolveReportSchema,
  toggleOrgStatusSchema,
  type ModerateEventInput,
  type ResolveReportInput,
  type ToggleOrgStatusInput,
} from '@gather/shared';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CurrentAuth } from '../auth/auth.decorator';
import { SessionAuthGuard } from '../auth/auth.guard';
import type { AuthContext } from '../auth/auth.types';
import { PlatformAdminGuard } from '../auth/org.guard';
import { AdminService } from './admin.service';

@Controller('admin')
@UseGuards(SessionAuthGuard, PlatformAdminGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('dashboard')
  async getDashboard() {
    const dashboard = await this.adminService.getDashboard();
    return { dashboard };
  }

  @Get('organizations')
  async listOrganizations(@Query('search') search?: string, @Query('status') status?: string) {
    return this.adminService.listOrganizations(search, status);
  }

  @Get('organizations/:organizationId')
  async getOrganization(@Param('organizationId', new ParseUUIDPipe()) organizationId: string) {
    return this.adminService.getOrganizationDetail(organizationId);
  }

  @Patch('organizations/:organizationId/status')
  async toggleOrganizationStatus(
    @CurrentAuth() auth: AuthContext,
    @Param('organizationId', new ParseUUIDPipe()) organizationId: string,
    @Body(new ZodValidationPipe(toggleOrgStatusSchema)) body: ToggleOrgStatusInput,
  ) {
    return this.adminService.setOrganizationStatus(
      auth.user.id,
      auth.user.email,
      organizationId,
      body.isActive,
    );
  }

  @Get('events')
  async listEvents(@Query('search') search?: string, @Query('status') status?: string) {
    return this.adminService.listEvents(search, status);
  }

  @Post('events/:eventId/moderate')
  @HttpCode(HttpStatus.OK)
  async moderateEvent(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Body(new ZodValidationPipe(moderateEventSchema)) body: ModerateEventInput,
  ) {
    return this.adminService.moderateEvent(auth.user.id, auth.user.email, eventId, body);
  }

  @Get('reports')
  async listReports(@Query('status') status?: string) {
    return this.adminService.listReports(status);
  }

  @Patch('reports/:reportId')
  async resolveReport(
    @CurrentAuth() auth: AuthContext,
    @Param('reportId', new ParseUUIDPipe()) reportId: string,
    @Body(new ZodValidationPipe(resolveReportSchema)) body: ResolveReportInput,
  ) {
    return this.adminService.resolveReport(auth.user.id, auth.user.email, reportId, body);
  }

  @Get('activity')
  async listActivity() {
    return this.adminService.listActivity();
  }
}
