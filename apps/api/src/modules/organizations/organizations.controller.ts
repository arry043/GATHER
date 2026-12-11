import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  acceptInvitationSchema,
  inviteMemberSchema,
  updateMemberRoleSchema,
  updateOrganizationSchema,
  type AcceptInvitationInput,
  type InviteMemberInput,
  type UpdateMemberRoleInput,
  type UpdateOrganizationInput,
} from '@gather/shared';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CurrentAuth, OrgRoles } from '../auth/auth.decorator';
import { SessionAuthGuard } from '../auth/auth.guard';
import type { AuthContext } from '../auth/auth.types';
import { OrgMemberGuard, OrgRolesGuard } from '../auth/org.guard';
import { OrganizationsService } from './organizations.service';

@Controller('organizations')
@UseGuards(SessionAuthGuard)
export class OrganizationsController {
  constructor(private readonly organizationsService: OrganizationsService) {}

  @Post('accept-invitation')
  @HttpCode(HttpStatus.OK)
  async acceptInvitation(
    @CurrentAuth() auth: AuthContext,
    @Body(new ZodValidationPipe(acceptInvitationSchema)) body: AcceptInvitationInput,
  ) {
    return this.organizationsService.acceptInvitation(auth.user.id, auth.user.email, body.token);
  }

  @Get('me')
  @UseGuards(OrgMemberGuard)
  async getMyOrganization(@CurrentAuth() auth: AuthContext) {
    const organization = await this.organizationsService.getMyOrganization(
      auth.activeOrganizationId!,
    );
    return { organization };
  }

  @Patch('me')
  @UseGuards(OrgMemberGuard, OrgRolesGuard)
  @OrgRoles('ORGANIZATION_OWNER', 'ORGANIZATION_ADMIN')
  async updateMyOrganization(
    @CurrentAuth() auth: AuthContext,
    @Body(new ZodValidationPipe(updateOrganizationSchema)) body: UpdateOrganizationInput,
  ) {
    const organization = await this.organizationsService.updateMyOrganization(
      auth.activeOrganizationId!,
      body,
    );
    return { organization };
  }

  @Post('me/logo')
  @UseGuards(OrgMemberGuard, OrgRolesGuard)
  @OrgRoles('ORGANIZATION_OWNER', 'ORGANIZATION_ADMIN')
  @UseInterceptors(FileInterceptor('file'))
  async uploadLogo(
    @CurrentAuth() auth: AuthContext,
    @UploadedFile() file: Express.Multer.File | undefined,
  ) {
    const organization = await this.organizationsService.updateOrganizationLogo(
      auth.activeOrganizationId!,
      file,
    );
    return { organization };
  }

  @Get('me/members')
  @UseGuards(OrgMemberGuard)
  async listMembers(@CurrentAuth() auth: AuthContext) {
    const members = await this.organizationsService.listMembers(auth.activeOrganizationId!);
    return { members };
  }

  @Patch('me/members/:memberId')
  @UseGuards(OrgMemberGuard, OrgRolesGuard)
  @OrgRoles('ORGANIZATION_OWNER', 'ORGANIZATION_ADMIN')
  async updateMemberRole(
    @CurrentAuth() auth: AuthContext,
    @Param('memberId', new ParseUUIDPipe()) memberId: string,
    @Body(new ZodValidationPipe(updateMemberRoleSchema)) body: UpdateMemberRoleInput,
  ) {
    return this.organizationsService.updateMemberRole(auth.activeOrganizationId!, memberId, body);
  }

  @Delete('me/members/:memberId')
  @UseGuards(OrgMemberGuard, OrgRolesGuard)
  @OrgRoles('ORGANIZATION_OWNER', 'ORGANIZATION_ADMIN')
  async removeMember(
    @CurrentAuth() auth: AuthContext,
    @Param('memberId', new ParseUUIDPipe()) memberId: string,
  ) {
    return this.organizationsService.removeMember(auth.activeOrganizationId!, memberId);
  }

  @Get('me/invitations')
  @UseGuards(OrgMemberGuard)
  async listInvitations(@CurrentAuth() auth: AuthContext) {
    return this.organizationsService.listInvitations(auth.activeOrganizationId!);
  }

  @Post('me/invitations')
  @UseGuards(OrgMemberGuard, OrgRolesGuard)
  @OrgRoles('ORGANIZATION_OWNER', 'ORGANIZATION_ADMIN')
  async inviteMember(
    @CurrentAuth() auth: AuthContext,
    @Body(new ZodValidationPipe(inviteMemberSchema)) body: InviteMemberInput,
  ) {
    return this.organizationsService.inviteMember(
      auth.activeOrganizationId!,
      auth.user.id,
      auth.user.fullName,
      body,
    );
  }

  @Delete('me/invitations/:invitationId')
  @UseGuards(OrgMemberGuard, OrgRolesGuard)
  @OrgRoles('ORGANIZATION_OWNER', 'ORGANIZATION_ADMIN')
  async revokeInvitation(
    @CurrentAuth() auth: AuthContext,
    @Param('invitationId', new ParseUUIDPipe()) invitationId: string,
  ) {
    return this.organizationsService.revokeInvitation(auth.activeOrganizationId!, invitationId);
  }

  @Get('me/notifications')
  @UseGuards(OrgMemberGuard)
  async listNotifications(@CurrentAuth() auth: AuthContext) {
    return this.organizationsService.listNotifications(auth.activeOrganizationId!);
  }

  @Get('me/activity')
  @UseGuards(OrgMemberGuard)
  async listActivityLogs(@CurrentAuth() auth: AuthContext) {
    return this.organizationsService.listActivityLogs(auth.activeOrganizationId!);
  }
}
