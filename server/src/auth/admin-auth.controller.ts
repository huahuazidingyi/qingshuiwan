import { Body, Controller, Get, HttpCode, Post, Req, Res, UnauthorizedException } from '@nestjs/common';
import { ApiBody, ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { FastifyReply } from 'fastify';
import { z } from 'zod';
import { AuditService } from '../common/audit.service.js';
import { clearAdminCookie, getClientIp, setAdminCookie, type AuthenticatedRequest } from '../common/http.js';
import { parseInput } from '../common/validation.js';
import { AdminGuard } from './admin.guard.js';
import { AuthService } from './auth.service.js';
import { CurrentAdmin } from './current-principal.decorator.js';
import { UseGuards } from '@nestjs/common';
import type { AdminPrincipal } from '../common/http.js';

const loginSchema = z.object({
  username: z.string().trim().min(1, '请输入管理员账号。').max(50),
  password: z.string().min(1, '请输入密码。').max(100),
});

@ApiTags('管理端-认证')
@Controller('admin/auth')
export class AdminAuthController {
  constructor(private readonly auth: AuthService, private readonly audit: AuditService) {}

  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: '管理员账号密码登录，签发 HttpOnly 会话 Cookie' })
  @ApiBody({ schema: { type: 'object', required: ['username', 'password'], properties: { username: { type: 'string' }, password: { type: 'string', format: 'password' } } } })
  async login(@Body() body: unknown, @Req() request: AuthenticatedRequest, @Res({ passthrough: true }) reply: FastifyReply) {
    const input = parseInput(loginSchema, body);
    const result = await this.auth.loginAdmin(input.username, input.password);
    setAdminCookie(reply, result.token, result.expiresAt);
    await this.audit.write({ actorType: 'ADMIN', actorId: result.admin.id, actorName: result.admin.displayName, action: 'ADMIN_LOGIN', requestId: request.id, metadata: { ip: getClientIp(request) } });
    return { data: { admin: result.admin, expiresAt: result.expiresAt } };
  }

  @Get('me')
  @UseGuards(AdminGuard)
  @ApiCookieAuth('qsw_admin_session')
  @ApiOperation({ summary: '读取当前管理员会话' })
  me(@CurrentAdmin() admin: AdminPrincipal) {
    return { data: { admin } };
  }

  @Post('logout')
  @HttpCode(200)
  @UseGuards(AdminGuard)
  @ApiCookieAuth('qsw_admin_session')
  @ApiOperation({ summary: '注销管理员会话' })
  async logout(@Req() request: AuthenticatedRequest, @Res({ passthrough: true }) reply: FastifyReply) {
    const token = request.cookies?.qsw_admin_session;
    await this.auth.logoutAdmin(token);
    clearAdminCookie(reply);
    return { data: { ok: true } };
  }
}