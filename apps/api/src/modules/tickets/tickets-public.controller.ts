import { Controller, Get, Param } from '@nestjs/common';
import { TicketsService } from './tickets.service';

@Controller('public/events/:slug/tickets')
export class TicketsPublicController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Get()
  async listPublicTickets(@Param('slug') slug: string) {
    return this.ticketsService.listPublicTicketsBySlug(slug);
  }
}
