import { Module } from '@nestjs/common';
import { EventsModule } from '../events/events.module';
import { TicketsPublicController } from './tickets-public.controller';
import { TicketsController } from './tickets.controller';
import { TicketsService } from './tickets.service';

@Module({
  imports: [EventsModule],
  controllers: [TicketsController, TicketsPublicController],
  providers: [TicketsService],
  exports: [TicketsService],
})
export class TicketsModule {}
