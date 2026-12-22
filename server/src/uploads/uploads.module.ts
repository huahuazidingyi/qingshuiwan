import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AnyPrincipalGuard } from './any-principal.guard.js';
import { UploadsController } from './uploads.controller.js';
import { UploadsService } from './uploads.service.js';

@Module({
  imports: [AuthModule],
  controllers: [UploadsController],
  providers: [UploadsService, AnyPrincipalGuard],
  exports: [UploadsService],
})
export class UploadsModule {}
