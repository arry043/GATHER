import { Body, Controller, Param, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { createEventReportSchema, type CreateEventReportInput } from '@gather/shared';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { AdminService } from './admin.service';

@Controller('public/events/:slug/report')
export class AdminPublicReportController {
  constructor(private readonly adminService: AdminService) {}

  @Post()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async submitReport(
    @Param('slug') slug: string,
    @Body(new ZodValidationPipe(createEventReportSchema)) body: CreateEventReportInput,
  ) {
    return this.adminService.submitPublicReport(slug, body);
  }
}
