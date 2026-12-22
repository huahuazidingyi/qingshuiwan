import { Controller, Get, Module } from '@nestjs/common';
import { AdminModule } from './admin/admin.module.js';
import { AuthModule } from './auth/auth.module.js';
import { CommunityModule } from './community/community.module.js';
import { PrismaModule } from './common/prisma.module.js';
import { UploadsModule } from './uploads/uploads.module.js';

@Controller()
class HealthController {
  @Get('health')
  health() {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }
}

@Module({
  imports: [PrismaModule, AuthModule, CommunityModule, AdminModule, UploadsModule],
  controllers: [HealthController],
})
export class AppModule {}
