import { Module } from '@nestjs/common';
import { AdminAuthController } from './admin-auth.controller.js';
import { ResidentAuthController } from './resident-auth.controller.js';
import { AuthService } from './auth.service.js';
import { AdminGuard } from './admin.guard.js';
import { ResidentGuard } from './resident.guard.js';
import { AuditService } from '../common/audit.service.js';

@Module({
  controllers: [AdminAuthController, ResidentAuthController],
  providers: [AuthService, AdminGuard, ResidentGuard, AuditService],
  exports: [AuthService, AdminGuard, ResidentGuard, AuditService],
})
export class AuthModule {}