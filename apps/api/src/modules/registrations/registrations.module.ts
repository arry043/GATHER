import { Module } from '@nestjs/common';
import { FormBuilderModule } from '../form-builder/form-builder.module';
import { RegistrationsPublicController } from './registrations-public.controller';
import { RegistrationsController } from './registrations.controller';
import { RegistrationsService } from './registrations.service';

@Module({
  imports: [FormBuilderModule],
  controllers: [RegistrationsController, RegistrationsPublicController],
  providers: [RegistrationsService],
  exports: [RegistrationsService],
})
export class RegistrationsModule {}
