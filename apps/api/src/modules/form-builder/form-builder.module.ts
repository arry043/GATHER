import { Module } from '@nestjs/common';
import { EventsModule } from '../events/events.module';
import { FormBuilderPublicController } from './form-builder-public.controller';
import { FormBuilderController } from './form-builder.controller';
import { FormBuilderService } from './form-builder.service';

@Module({
  imports: [EventsModule],
  controllers: [FormBuilderController, FormBuilderPublicController],
  providers: [FormBuilderService],
  exports: [FormBuilderService],
})
export class FormBuilderModule {}
