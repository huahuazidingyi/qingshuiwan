import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CommunitySnapshotService } from './community-snapshot.service.js';

@ApiTags('公共-社区')
@Controller('community')
export class CommunityController {
  constructor(private readonly snapshot: CommunitySnapshotService) {}

  @Get('catalogs')
  @ApiOperation({ summary: '获取无需登录的社区基础目录' })
  catalogs() { return this.snapshot.publicCatalogs(); }
}
