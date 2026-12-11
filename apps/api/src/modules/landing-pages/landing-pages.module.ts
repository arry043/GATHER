import { Module } from '@nestjs/common';
import { EventsModule } from '../events/events.module';
import { LandingPagesPublicController } from './landing-pages-public.controller';
import { LandingPagesController } from './landing-pages.controller';
import { LandingPagesService } from './landing-pages.service';

@Module({
  imports: [EventsModule],
  controllers: [LandingPagesController, LandingPagesPublicController],
  providers: [LandingPagesService],
  exports: [LandingPagesService],
})
export class LandingPagesModule {}
