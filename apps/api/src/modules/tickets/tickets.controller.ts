import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  createTicketSchema,
  updateEventCapacitySchema,
  updateTicketSchema,
  type CreateTicketInput,
  type UpdateEventCapacityInput,
  type UpdateTicketInput,
} from '@gather/shared';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CurrentAuth } from '../auth/auth.decorator';
import { SessionAuthGuard } from '../auth/auth.guard';
import type { AuthContext } from '../auth/auth.types';
import { OrgMemberGuard } from '../auth/org.guard';
import { TicketsService } from './tickets.service';

@Controller('events/:eventId')
@UseGuards(SessionAuthGuard, OrgMemberGuard)
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Get('tickets')
  async listTickets(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
  ) {
    return this.ticketsService.listForEvent(auth.activeOrganizationId!, eventId);
  }

  @Post('tickets')
  async createTicket(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Body(new ZodValidationPipe(createTicketSchema)) body: CreateTicketInput,
  ) {
    return this.ticketsService.create(auth.activeOrganizationId!, eventId, body);
  }

  @Patch('tickets/:ticketId')
  async updateTicket(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Param('ticketId', new ParseUUIDPipe()) ticketId: string,
    @Body(new ZodValidationPipe(updateTicketSchema)) body: UpdateTicketInput,
  ) {
    return this.ticketsService.update(auth.activeOrganizationId!, eventId, ticketId, body);
  }

  @Delete('tickets/:ticketId')
  async deleteTicket(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Param('ticketId', new ParseUUIDPipe()) ticketId: string,
  ) {
    return this.ticketsService.remove(auth.activeOrganizationId!, eventId, ticketId);
  }

  @Patch('capacity')
  async updateCapacity(
    @CurrentAuth() auth: AuthContext,
    @Param('eventId', new ParseUUIDPipe()) eventId: string,
    @Body(new ZodValidationPipe(updateEventCapacitySchema)) body: UpdateEventCapacityInput,
  ) {
    return this.ticketsService.updateEventCapacity(
      auth.activeOrganizationId!,
      eventId,
      body.maxCapacity,
    );
  }
}
