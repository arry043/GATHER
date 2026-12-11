import { Controller, Get, Header, Param, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { CheckInService } from './checkin.service';

@Controller('public/tickets')
export class CheckInPublicController {
  constructor(private readonly checkInService: CheckInService) {}

  @Get(':ticketReference')
  async getTicket(@Param('ticketReference') ticketReference: string, @Query('token') token = '') {
    const ticket = await this.checkInService.getPublicTicket(ticketReference, token);
    return { ticket };
  }

  @Get(':ticketReference/pdf')
  @Header('Content-Type', 'application/pdf')
  async downloadTicketPdf(
    @Param('ticketReference') ticketReference: string,
    @Query('token') token = '',
    @Res() res: Response,
  ) {
    const pdf = await this.checkInService.generateTicketPdf(ticketReference, token);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="gather-ticket-${ticketReference}.pdf"`,
    );
    res.send(pdf);
  }
}
