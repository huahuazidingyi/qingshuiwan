import { Body, Controller, HttpCode, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UploadOwnerType } from '@prisma/client';
import type { AuthenticatedRequest } from '../common/http.js';
import { AnyPrincipalGuard } from './any-principal.guard.js';
import { UploadsService } from './uploads.service.js';

@ApiTags('文件上传')
@ApiCookieAuth('qsw_admin_session')
@ApiBearerAuth()
@UseGuards(AnyPrincipalGuard)
@Controller('uploads')
export class UploadsController {
  constructor(private readonly uploads: UploadsService) {}

  @Post('presign')
  @HttpCode(200)
  @ApiOperation({ summary: '获取 S3/MinIO 直传预签名地址' })
  presign(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    const owner = request.admin
      ? { type: UploadOwnerType.ADMIN, id: request.admin.id }
      : { type: UploadOwnerType.RESIDENT, id: request.resident!.id, residentId: request.resident!.id };
    return this.uploads.presign(body, owner);
  }

  @Post(':id/confirm')
  @HttpCode(200)
  @ApiOperation({ summary: '确认文件已上传并校验归属' })
  confirm(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    const owner = request.admin
      ? { type: UploadOwnerType.ADMIN, id: request.admin.id }
      : { type: UploadOwnerType.RESIDENT, id: request.resident!.id, residentId: request.resident!.id };
    return this.uploads.confirm(id, owner);
  }
}
