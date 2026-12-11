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
import {
  performCheckInSchema,
  verifyCheckInSchema,
  type PerformCheckInInput,
  type VerifyCheckInInput,
} from '@gather/shared';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CurrentAuth } from '../auth/auth.decorator';
import { SessionAuthGuard } from '../auth/auth.guard';
import type { AuthContext } from '../auth/auth.types';
import { OrgMemberGuard } from '../auth/org.guard';
import { CheckInService } from './checkin.service';

@Controller('events/:eventId/check-in')
@UseGuards(SessionAuthGuard, OrgMemberGuard)
export class CheckInController {
  constructor(private readonly checkInService: CheckInService) {}

  @Get('stats')
  async getStats(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
  ) {
    const stats = await this.checkInService.getAttendanceStats(auth.activeOrganizationId!, eventId);
    return { stats };
  }

  @Post('verify')
  @HttpCode(HttpStatus.OK)
  async verify(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Body(new ZodValidationPipe(verifyCheckInSchema)) body: VerifyCheckInInput,
  ) {
    return this.checkInService.verifyCode(auth.activeOrganizationId!, eventId, body.code);
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  async perform(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Body(new ZodValidationPipe(performCheckInSchema)) body: PerformCheckInInput,
  ) {
    return this.checkInService.performCheckIn(
      auth.activeOrganizationId!,
      eventId,
      auth.user.id,
      auth.user.fullName,
      body,
    );
  }
}
