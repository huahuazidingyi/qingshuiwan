import {
  Body, Controller, Delete, ForbiddenException, Get, Headers, HttpCode, Param, Patch, Post, Put, Query, UseGuards,
} from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminGuard } from '../auth/admin.guard.js';
import { CurrentAdmin } from '../auth/current-principal.decorator.js';
import { RequestId } from '../auth/request-id.decorator.js';
import type { AdminPrincipal } from '../common/http.js';
import { CommunitySnapshotService } from '../community/community-snapshot.service.js';
import { AdminService } from './admin.service.js';

type BodyRecord = Record<string, unknown>;
const record = (body: unknown): BodyRecord => (body && typeof body === 'object' ? body as BodyRecord : {});

function requirePermission(actor: AdminPrincipal, permission: string) {
  if (!actor.role.permissions.includes('*') && !actor.role.permissions.includes(permission)) {
    throw new ForbiddenException({ code: 'ADMIN_PERMISSION_DENIED', message: '当前账号无权执行此操作。' });
  }
}

@ApiTags('管理端-社区')
@ApiCookieAuth('qsw_admin_session')
@UseGuards(AdminGuard)
@Controller('admin')
export class AdminController {
  constructor(private readonly admin: AdminService, private readonly snapshot: CommunitySnapshotService) {}

  @Get('community/snapshot')
  @ApiOperation({ summary: '获取管理端社区运营快照' })
  getSnapshot(@CurrentAdmin() actor: AdminPrincipal) {
    const canRead = actor.role.permissions.includes('*') || actor.role.permissions.some(permission => [
      'service:manage', 'activity:manage', 'resident:manage', 'banner:manage', 'order:manage',
      'points:adjust', 'content:review', 'need:review', 'feedback:manage', 'audit:read', 'system:manage',
    ].includes(permission));
    if (!canRead) throw new ForbiddenException({ code: 'ADMIN_PERMISSION_DENIED', message: '当前账号无权查看运营数据。' });
    return this.snapshot.forAdmin(actor.role.permissions);
  }

  @Post('services')
  createService(@CurrentAdmin() actor: AdminPrincipal, @Body() body: unknown, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'service:manage');
    return this.admin.createService(record(body), actor, { idempotencyKey: key, requestId });
  }
  @Patch('services/:id')
  updateService(@Param('id') id: string, @CurrentAdmin() actor: AdminPrincipal, @Body() body: unknown, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'service:manage');
    return this.admin.updateService(id, record(body), actor, { idempotencyKey: key, requestId });
  }
  @Delete('services/:id')
  deleteService(@Param('id') id: string, @CurrentAdmin() actor: AdminPrincipal, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'service:manage');
    return this.admin.deleteService(id, actor, { idempotencyKey: key, requestId });
  }

  @Post('rewards')
  createReward(@CurrentAdmin() actor: AdminPrincipal, @Body() body: unknown, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'order:manage');
    return this.admin.createReward(record(body), actor, { idempotencyKey: key, requestId });
  }
  @Patch('rewards/:id')
  updateReward(@Param('id') id: string, @CurrentAdmin() actor: AdminPrincipal, @Body() body: unknown, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'order:manage');
    return this.admin.updateReward(id, record(body), actor, { idempotencyKey: key, requestId });
  }
  @Delete('rewards/:id')
  deleteReward(@Param('id') id: string, @CurrentAdmin() actor: AdminPrincipal, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'order:manage');
    return this.admin.deleteReward(id, actor, { idempotencyKey: key, requestId });
  }

  @Post('topics')
  createTopic(@CurrentAdmin() actor: AdminPrincipal, @Body() body: unknown, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'content:review');
    return this.admin.createTopic(record(body), actor, { idempotencyKey: key, requestId });
  }
  @Patch('topics/:id')
  updateTopic(@Param('id') id: string, @CurrentAdmin() actor: AdminPrincipal, @Body() body: unknown, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'content:review');
    return this.admin.updateTopic(id, record(body), actor, { idempotencyKey: key, requestId });
  }
  @Delete('topics/:id')
  deleteTopic(@Param('id') id: string, @CurrentAdmin() actor: AdminPrincipal, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'content:review');
    return this.admin.deleteTopic(id, actor, { idempotencyKey: key, requestId });
  }

  @Post('banners')
  createBanner(@CurrentAdmin() actor: AdminPrincipal, @Body() body: unknown, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'banner:manage');
    return this.admin.saveBanner(record(body), actor, { idempotencyKey: key, requestId });
  }
  @Patch('banners/:id')
  updateBanner(@Param('id') id: string, @CurrentAdmin() actor: AdminPrincipal, @Body() body: unknown, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'banner:manage');
    return this.admin.saveBanner({ ...record(body), id }, actor, { idempotencyKey: key, requestId });
  }
  @Delete('banners/:id')
  deleteBanner(@Param('id') id: string, @CurrentAdmin() actor: AdminPrincipal, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'banner:manage');
    return this.admin.deleteBanner(id, actor, { idempotencyKey: key, requestId });
  }
  @Post('banners/reorder')
  @HttpCode(200)
  reorderBanners(@CurrentAdmin() actor: AdminPrincipal, @Body() body: unknown, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'banner:manage');
    const input = record(body);
    const ids = Array.isArray(input.orderedIds) ? input.orderedIds : Array.isArray(input.ids) ? input.ids : [];
    return this.admin.reorderBanners(ids.map(String), actor, { idempotencyKey: key, requestId });
  }

  @Post('activities')
  createActivity(@CurrentAdmin() actor: AdminPrincipal, @Body() body: unknown, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'activity:manage');
    return this.admin.createActivity(record(body), actor, { idempotencyKey: key, requestId });
  }
  @Patch('activities/:id')
  updateActivity(@Param('id') id: string, @CurrentAdmin() actor: AdminPrincipal, @Body() body: unknown, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'activity:manage');
    return this.admin.updateActivity(id, record(body), actor, { idempotencyKey: key, requestId });
  }
  @Put('activities/:id/article')
  saveActivityArticle(@Param('id') id: string, @CurrentAdmin() actor: AdminPrincipal, @Body() body: unknown, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'activity:manage');
    return this.admin.saveActivityArticle(id, String(record(body).article ?? record(body).content ?? ''), actor, { idempotencyKey: key, requestId });
  }

  @Post('feedbacks/:id/reply')
  @HttpCode(200)
  replyFeedback(@Param('id') id: string, @CurrentAdmin() actor: AdminPrincipal, @Body() body: unknown, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'feedback:manage');
    return this.admin.replyFeedback(id, record(body), actor, { idempotencyKey: key, requestId });
  }
  @Delete('feedbacks/:id')
  deleteFeedback(@Param('id') id: string, @CurrentAdmin() actor: AdminPrincipal, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'feedback:manage');
    return this.admin.deleteFeedback(id, actor, { idempotencyKey: key, requestId });
  }

  @Patch('posts/:id/review')
  reviewPost(@Param('id') id: string, @CurrentAdmin() actor: AdminPrincipal, @Body() body: unknown, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'content:review');
    return this.admin.reviewPost(id, String(record(body).status ?? ''), actor, { idempotencyKey: key, requestId });
  }
  @Patch('comments/:id/review')
  reviewComment(@Param('id') id: string, @CurrentAdmin() actor: AdminPrincipal, @Body() body: unknown, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'content:review');
    return this.admin.reviewComment(id, String(record(body).status ?? ''), actor, { idempotencyKey: key, requestId });
  }
  @Patch('needs/:id/review')
  reviewNeed(@Param('id') id: string, @CurrentAdmin() actor: AdminPrincipal, @Body() body: unknown, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'need:review');
    return this.admin.reviewNeed(id, record(body), actor, { idempotencyKey: key, requestId });
  }

  @Post('service-enrollments/:id/complete')
  @HttpCode(200)
  completeEnrollment(@Param('id') id: string, @CurrentAdmin() actor: AdminPrincipal, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'service:manage');
    return this.admin.completeEnrollment(id, actor, { idempotencyKey: key, requestId });
  }
  @Post('orders/redeem')
  @HttpCode(200)
  redeemOrder(@CurrentAdmin() actor: AdminPrincipal, @Body() body: unknown, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'order:manage');
    return this.admin.redeemOrder(record(body), actor, { idempotencyKey: key, requestId });
  }
  @Put('interaction-rules')
  saveInteractionRules(@CurrentAdmin() actor: AdminPrincipal, @Body() body: unknown, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'points:adjust');
    return this.admin.saveInteractionRules(record(body), actor, { idempotencyKey: key, requestId });
  }

  @Get('notices')
  listNotices(@CurrentAdmin() actor: AdminPrincipal) {
    requirePermission(actor, 'banner:manage');
    return this.admin.listNotices();
  }
  @Post('notices')
  createNotice(@CurrentAdmin() actor: AdminPrincipal, @Body() body: unknown, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'banner:manage');
    return this.admin.createNotice(record(body), actor, { idempotencyKey: key, requestId });
  }
  @Patch('notices/:id')
  updateNotice(@Param('id') id: string, @CurrentAdmin() actor: AdminPrincipal, @Body() body: unknown, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'banner:manage');
    return this.admin.updateNotice(id, record(body), actor, { idempotencyKey: key, requestId });
  }
  @Delete('notices/:id')
  deleteNotice(@Param('id') id: string, @CurrentAdmin() actor: AdminPrincipal, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'banner:manage');
    return this.admin.deleteNotice(id, actor, { idempotencyKey: key, requestId });
  }

  @Get('residents')
  listResidents(@CurrentAdmin() actor: AdminPrincipal, @Query('keyword') keyword?: string, @Query('status') status?: string) {
    requirePermission(actor, 'resident:manage');
    return this.admin.listResidents({ keyword, status });
  }
  @Patch('residents/:id/status')
  updateResidentStatus(@Param('id') id: string, @CurrentAdmin() actor: AdminPrincipal, @Body() body: unknown, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'resident:manage');
    return this.admin.updateResidentStatus(id, record(body).status, actor, { idempotencyKey: key, requestId });
  }
  @Post('residents/:id/points')
  @HttpCode(200)
  adjustResidentPoints(@Param('id') id: string, @CurrentAdmin() actor: AdminPrincipal, @Body() body: unknown, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'points:adjust');
    return this.admin.adjustResidentPoints(id, record(body), actor, { idempotencyKey: key, requestId });
  }

  @Get('admins')
  listAdmins(@CurrentAdmin() actor: AdminPrincipal) {
    requirePermission(actor, 'admin:manage');
    return this.admin.listAdmins();
  }
  @Get('roles')
  listRoles(@CurrentAdmin() actor: AdminPrincipal) {
    requirePermission(actor, 'admin:manage');
    return this.admin.listRoles();
  }
  @Post('admins')
  createAdmin(@CurrentAdmin() actor: AdminPrincipal, @Body() body: unknown, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'admin:manage');
    return this.admin.createAdmin(record(body), actor, { idempotencyKey: key, requestId });
  }
  @Patch('admins/:id/status')
  updateAdminStatus(@Param('id') id: string, @CurrentAdmin() actor: AdminPrincipal, @Body() body: unknown, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'admin:manage');
    return this.admin.updateAdminStatus(id, record(body).status, actor, { idempotencyKey: key, requestId });
  }
  @Delete('admins/:id')
  deleteAdmin(@Param('id') id: string, @CurrentAdmin() actor: AdminPrincipal, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'admin:manage');
    return this.admin.deleteAdmin(id, actor, { idempotencyKey: key, requestId });
  }
  @Post('admins/:id/reset-password')
  @HttpCode(200)
  resetAdminPassword(@Param('id') id: string, @CurrentAdmin() actor: AdminPrincipal, @Body() body: unknown, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'admin:manage');
    return this.admin.resetAdminPassword(id, record(body).password, actor, { idempotencyKey: key, requestId });
  }

  @Get('audit-logs')
  listAuditLogs(@CurrentAdmin() actor: AdminPrincipal, @Query('action') action?: string, @Query('actorId') actorId?: string, @Query('page') page?: string, @Query('pageSize') pageSize?: string) {
    requirePermission(actor, 'audit:read');
    return this.admin.listAuditLogs({ action, actorId, page, pageSize });
  }
  @Get('home-config')
  getHomeConfig(@CurrentAdmin() actor: AdminPrincipal) {
    requirePermission(actor, 'banner:manage');
    return this.admin.getHomeConfig();
  }
  @Put('home-config')
  saveHomeConfig(@CurrentAdmin() actor: AdminPrincipal, @Body() body: unknown) {
    requirePermission(actor, 'banner:manage');
    return this.admin.saveHomeConfig(record(body));
  }
  @Get('settings')
  getSettings(@CurrentAdmin() actor: AdminPrincipal) {
    requirePermission(actor, 'system:manage');
    return this.admin.getSettings();
  }
  @Put('settings')
  saveSettings(@CurrentAdmin() actor: AdminPrincipal, @Body() body: unknown, @Headers('idempotency-key') key?: string, @RequestId() requestId?: string) {
    requirePermission(actor, 'system:manage');
    return this.admin.saveSettings(record(body), actor, { idempotencyKey: key, requestId });
  }
}
