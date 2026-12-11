import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { cancelRegistrationSchema, type CancelRegistrationInput } from '@gather/shared';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CurrentAuth } from '../auth/auth.decorator';
import { SessionAuthGuard } from '../auth/auth.guard';
import type { AuthContext } from '../auth/auth.types';
import { OrgMemberGuard } from '../auth/org.guard';
import { RegistrationsService } from './registrations.service';

@Controller('events/:eventId')
@UseGuards(SessionAuthGuard, OrgMemberGuard)
export class RegistrationsController {
  constructor(private readonly registrationsService: RegistrationsService) {}

  @Post('registrations/:registrationId/cancel')
  @HttpCode(HttpStatus.OK)
  async cancelRegistration(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Param('registrationId', new ParseUUIDPipe()) registrationId: string,
    @Body(new ZodValidationPipe(cancelRegistrationSchema)) body: CancelRegistrationInput,
  ) {
    return this.registrationsService.cancelRegistration(
      auth.activeOrganizationId!,
      eventId,
      registrationId,
      auth.user.id,
      auth.user.fullName,
      body,
    );
  }

  @Get('waitlist')
  async listWaitlist(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
  ) {
    return this.registrationsService.listWaitlist(auth.activeOrganizationId!, eventId);
  }

  @Post('waitlist/:entryId/promote')
  @HttpCode(HttpStatus.OK)
  async promoteWaitlist(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Param('entryId', new ParseUUIDPipe()) entryId: string,
  ) {
    return this.registrationsService.promoteWaitlistEntry(
      auth.activeOrganizationId!,
      eventId,
      entryId,
    );
  }
}
