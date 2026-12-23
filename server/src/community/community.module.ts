import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { IdempotencyService } from '../common/idempotency.service.js';
import { SettingsService } from '../common/settings.service.js';
import { CommunityController } from './community.controller.js';
import { CommunitySnapshotService } from './community-snapshot.service.js';
import { PointsService } from './points.service.js';
import { ResidentActionsService } from './resident-actions.service.js';
import { ResidentController } from './resident.controller.js';

@Module({
  imports: [AuthModule],
  controllers: [CommunityController, ResidentController],
  providers: [CommunitySnapshotService, ResidentActionsService, PointsService, IdempotencyService, SettingsService],
  exports: [CommunitySnapshotService, PointsService, SettingsService, IdempotencyService],
})
export class CommunityModule {}
