import { Global, Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { SessionAuthGuard } from './auth.guard';
import { AuthService } from './auth.service';
import { OrgMemberGuard, OrgOwnerGuard, PlatformAdminGuard } from './org.guard';

@Global()
@Module({
  controllers: [AuthController],
  providers: [AuthService, SessionAuthGuard, OrgMemberGuard, OrgOwnerGuard, PlatformAdminGuard],
  exports: [AuthService, SessionAuthGuard, OrgMemberGuard, OrgOwnerGuard, PlatformAdminGuard],
})
export class AuthModule {}
