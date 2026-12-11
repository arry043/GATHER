import { Module } from '@nestjs/common';
import { CheckInPublicController } from './checkin-public.controller';
import { CheckInController } from './checkin.controller';
import { CheckInService } from './checkin.service';

@Module({
  controllers: [CheckInController, CheckInPublicController],
  providers: [CheckInService],
  exports: [CheckInService],
})
export class CheckInModule {}
