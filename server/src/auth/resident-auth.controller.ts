import { Body, Controller, Get, HttpCode, Patch, Post, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { FastifyReply } from 'fastify';
import { z } from 'zod';
import { parseInput } from '../common/validation.js';
import type { ResidentPrincipal, ResidentProfile } from '../common/http.js';
import { AuthService } from './auth.service.js';
import { CurrentResident } from './current-principal.decorator.js';
import { ResidentGuard } from './resident.guard.js';

const phoneLoginSchema = z.object({
  code: z.string().trim().min(1, '缺少微信登录凭证。').max(200),
  phoneCode: z.string().trim().min(1, '缺少微信手机号授权凭证。').max(500),
  nickname: z.string().trim().max(30).optional(),
}).strict();

const profileSchema = z.object({
  nickname: z.string().trim().min(1, '昵称不能为空。').max(30).optional(),
  avatarUrl: z.string().trim().max(500).optional(),
}).strict();

function publicResidentProfile(resident: ResidentPrincipal): ResidentProfile {
  return {
    id: resident.id,
    nickname: resident.nickname,
    avatarUrl: resident.avatarUrl,
    phone: resident.phone,
  };
}

@ApiTags('居民端-认证')
@Controller('resident/auth')
export class ResidentAuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('wechat-phone')
  @HttpCode(200)
  @ApiOperation({ summary: '微信手机号授权登录' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['code', 'phoneCode'],
      properties: {
        code: { type: 'string', description: 'uni.login 返回的临时登录凭证' },
        phoneCode: { type: 'string', description: 'getPhoneNumber 返回的手机号授权凭证' },
        nickname: { type: 'string', description: '微信号称建议或用户填写的昵称' },
      },
    },
  })
  async wechatPhone(@Body() body: unknown, @Res({ passthrough: true }) reply: FastifyReply) {
    const input = parseInput(phoneLoginSchema, body);
    const result = await this.auth.loginResidentWithWechatPhone(input);
    reply.header('Cache-Control', 'no-store');
    return { data: { token: result.token, expiresAt: result.expiresAt, resident: result.resident } };
  }

  @Get('me')
  @UseGuards(ResidentGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '读取居民资料' })
  me(@CurrentResident() resident: ResidentPrincipal) {
    return { data: { resident: publicResidentProfile(resident) } };
  }

  @Patch('me')
  @UseGuards(ResidentGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '更新居民昵称与头像' })
  async updateMe(@CurrentResident() resident: ResidentPrincipal, @Body() body: unknown) {
    const input = parseInput(profileSchema, body);
    const profile = await this.auth.updateResidentProfile(resident.id, input);
    return { data: { resident: profile } };
  }
}