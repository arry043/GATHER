import { Controller, Get, Param, Query } from '@nestjs/common';
import { listEventsQuerySchema, type ListEventsQuery } from '@gather/shared';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { EventsService } from './events.service';

@Controller('public/events')
export class EventsPublicController {
  constructor(private readonly eventsService: EventsService) {}

  @Get()
  async listPublicEvents(
    @Query(new ZodValidationPipe(listEventsQuerySchema)) query: ListEventsQuery,
  ) {
    return this.eventsService.listPublicEvents(query);
  }

  @Get(':slug')
  async getPublicEvent(@Param('slug') slug: string) {
    const event = await this.eventsService.getPublicEventBySlug(slug);
    return { event };
  }
}
