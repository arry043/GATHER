import {
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import {
  analyticsQuerySchema,
  listParticipantsQuerySchema,
  type AnalyticsQuery,
  type ListParticipantsQuery,
} from '@gather/shared';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CurrentAuth } from '../auth/auth.decorator';
import { SessionAuthGuard } from '../auth/auth.guard';
import type { AuthContext } from '../auth/auth.types';
import { OrgMemberGuard } from '../auth/org.guard';
import { ParticipantsService } from './participants.service';

@Controller()
@UseGuards(SessionAuthGuard, OrgMemberGuard)
export class ParticipantsController {
  constructor(private readonly participantsService: ParticipantsService) {}

  @Get('participants')
  async listParticipants(
    @CurrentAuth() auth: AuthContext,
    @Query(new ZodValidationPipe(listParticipantsQuerySchema)) query: ListParticipantsQuery,
  ) {
    return this.participantsService.listParticipants(auth.activeOrganizationId!, query);
  }

  @Get('participants/export')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  async exportParticipants(
    @CurrentAuth() auth: AuthContext,
    @Query(new ZodValidationPipe(listParticipantsQuerySchema)) query: ListParticipantsQuery,
    @Res() res: Response,
  ) {
    const csv = await this.participantsService.exportParticipantsCsv(
      auth.activeOrganizationId!,
      query,
    );
    res.setHeader('Content-Disposition', 'attachment; filename="gather-participants.csv"');
    res.send(csv);
  }

  @Get('participants/:registrationId')
  async getParticipant(
    @CurrentAuth() auth: AuthContext,
    @Param('registrationId', new ParseUUIDPipe()) registrationId: string,
  ) {
    const participant = await this.participantsService.getParticipantDetail(
      auth.activeOrganizationId!,
      registrationId,
    );
    return { participant };
  }

  @Get('analytics')
  async getAnalytics(
    @CurrentAuth() auth: AuthContext,
    @Query(new ZodValidationPipe(analyticsQuerySchema)) query: AnalyticsQuery,
  ) {
    const analytics = await this.participantsService.getAnalytics(
      auth.activeOrganizationId!,
      query,
    );
    return { analytics };
  }
}
