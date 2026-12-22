import { Body, Controller, Get, HttpCode, Patch, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { FastifyReply } from 'fastify';
import { z } from 'zod';
import { parseInput } from '../common/validation.js';
import type { AuthenticatedRequest, ResidentPrincipal } from '../common/http.js';
import { AuthService } from './auth.service.js';
import { CurrentResident } from './current-principal.decorator.js';
import { ResidentGuard } from './resident.guard.js';

const loginSchema = z.object({
  code: z.string().trim().max(200).optional(),
  nickname: z.string().trim().max(30).optional(),
  avatarUrl: z.string().trim().max(500).optional(),
});

const profileSchema = z.object({
  nickname: z.string().trim().min(1).max(30).optional(),
  avatarUrl: z.string().trim().max(500).optional(),
  phone: z.string().trim().max(30).optional(),
});

@ApiTags('居民端-认证')
@Controller('resident/auth')
export class ResidentAuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('wechat')
  @HttpCode(200)
  @ApiOperation({ summary: '微信小程序静默登录（开发环境支持 dev- 前缀测试账号）' })
  @ApiBody({ schema: { type: 'object', properties: { code: { type: 'string' }, nickname: { type: 'string' }, avatarUrl: { type: 'string' } } } })
  async wechat(@Body() body: unknown, @Res({ passthrough: true }) reply: FastifyReply) {
    const input = parseInput(loginSchema, body);
    const result = await this.auth.loginResidentWithWechat(input);
    reply.header('Cache-Control', 'no-store');
    return { data: { token: result.token, expiresAt: result.expiresAt, resident: result.resident } };
  }

  @Get('me')
  @UseGuards(ResidentGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '读取居民资料' })
  me(@CurrentResident() resident: ResidentPrincipal) {
    return { data: { resident } };
  }

  @Patch('me')
  @UseGuards(ResidentGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '更新居民昵称、头像或手机号' })
  async updateMe(@CurrentResident() resident: ResidentPrincipal, @Body() body: unknown) {
    const input = parseInput(profileSchema, body);
    const profile = await this.auth.updateResidentProfile(resident.id, input);
    return { data: { resident: { id: profile.id, nickname: profile.nickname, avatarUrl: profile.avatarUrl, phone: profile.phone } } };
  }
}