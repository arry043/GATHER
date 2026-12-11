import { Module } from '@nestjs/common';
import { AdminPublicReportController } from './admin-public-report.controller';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';

@Module({
  controllers: [AdminController, AdminPublicReportController],
  providers: [AdminService],
  exports: [AdminService],
})
export class AdminModule {}
