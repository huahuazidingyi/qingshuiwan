import { BadGatewayException, Injectable, UnauthorizedException } from '@nestjs/common';
import { AccountStatus } from '@prisma/client';
import { createOpaqueToken, hashPassword, hashToken, verifyPassword } from '../common/crypto.js';
import { PrismaService } from '../common/prisma.service.js';
import type { AdminPrincipal, ResidentPrincipal } from '../common/http.js';

const ADMIN_SESSION_DAYS = 7;
const RESIDENT_SESSION_DAYS = 30;

type WechatSessionResponse = {
  openid?: string;
  unionid?: string;
  errcode?: number;
  errmsg?: string;
};

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async loginAdmin(username: string, password: string) {
    const admin = await this.prisma.adminUser.findUnique({ where: { username }, include: { role: true } });
    if (!admin || admin.status !== AccountStatus.ACTIVE || !(await verifyPassword(password, admin.passwordHash))) {
      throw new UnauthorizedException({ code: 'INVALID_CREDENTIALS', message: '账号或密码不正确。' });
    }
    const token = createOpaqueToken();
    const expiresAt = new Date(Date.now() + ADMIN_SESSION_DAYS * 86_400_000);
    const session = await this.prisma.adminSession.create({
      data: { tokenHash: hashToken(token), adminId: admin.id, expiresAt },
    });
    await this.prisma.adminUser.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });
    const principal: AdminPrincipal = {
      id: admin.id,
      username: admin.username,
      displayName: admin.displayName,
      role: {
        code: admin.role.code,
        name: admin.role.name,
        permissions: Array.isArray(admin.role.permissions) ? (admin.role.permissions as string[]) : [],
      },
      sessionId: session.id,
    };
    return { token, expiresAt, admin: principal };
  }

  async logoutAdmin(token: string | undefined) {
    if (token) await this.prisma.adminSession.deleteMany({ where: { tokenHash: hashToken(token) } });
  }

  async loginResidentWithWechat(input: { code?: string; nickname?: string; avatarUrl?: string }) {
    const appid = process.env.WECHAT_APPID;
    const secret = process.env.WECHAT_SECRET;
    const isDev = process.env.NODE_ENV !== 'production' && process.env.ALLOW_DEV_WECHAT_LOGIN !== 'false';
    let openid: string;
    let unionid: string | undefined;

    if (input.code?.startsWith('dev-') && !isDev) {
      throw new UnauthorizedException({ code: 'DEV_LOGIN_DISABLED', message: '开发登录已关闭。' });
    }

    if (input.code?.startsWith('dev-') || (!appid && !secret && isDev)) {
      openid = `dev_${(input.code || 'resident').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'resident'}`;
    } else {
      if (!appid || !secret) {
        throw new BadGatewayException({ code: 'WECHAT_NOT_CONFIGURED', message: '微信登录尚未配置。' });
      }
      if (!input.code) throw new UnauthorizedException({ code: 'WECHAT_CODE_REQUIRED', message: '缺少微信登录凭证。' });
      const url = new URL('https://api.weixin.qq.com/sns/jscode2session');
      url.searchParams.set('appid', appid);
      url.searchParams.set('secret', secret);
      url.searchParams.set('js_code', input.code);
      url.searchParams.set('grant_type', 'authorization_code');
      const response = await fetch(url);
      const payload = (await response.json()) as WechatSessionResponse;
      if (!response.ok || !payload.openid) {
        throw new UnauthorizedException({ code: 'WECHAT_LOGIN_FAILED', message: payload.errmsg || '微信登录失败。' });
      }
      openid = payload.openid;
      unionid = payload.unionid;
    }

    const existing = await this.prisma.resident.findUnique({ where: { openid } });
    const resident = existing
      ? await this.prisma.resident.update({
          where: { id: existing.id },
          data: {
            nickname: input.nickname?.trim() || existing.nickname,
            avatarUrl: input.avatarUrl || existing.avatarUrl,
            unionid: unionid || existing.unionid,
          },
        })
      : await this.prisma.resident.create({
          data: {
            openid,
            unionid,
            nickname: input.nickname?.trim() || (isDev ? '演示居民' : '新居民'),
            avatarUrl: input.avatarUrl,
            account: { create: { balance: 360, totalEarned: 580, totalSpent: 220 } },
            progress: { create: {} },
          },
        });

    if (resident.status !== AccountStatus.ACTIVE) {
      throw new UnauthorizedException({ code: 'RESIDENT_DISABLED', message: '该居民账号已被停用。' });
    }

    await this.seedWelcomeLedger(resident.id);
    const token = createOpaqueToken();
    const expiresAt = new Date(Date.now() + RESIDENT_SESSION_DAYS * 86_400_000);
    await this.prisma.residentSession.create({ data: { tokenHash: hashToken(token), residentId: resident.id, expiresAt } });
    const profile: ResidentPrincipal = {
      id: resident.id,
      nickname: resident.nickname,
      avatarUrl: resident.avatarUrl,
      sessionId: '',
    };
    return { token, expiresAt, resident: profile };
  }

  private async seedWelcomeLedger(residentId: string) {
    const count = await this.prisma.pointLedgerEntry.count({ where: { accountId: residentId } });
    if (count > 0) return;
    await this.prisma.pointLedgerEntry.createMany({
      data: [
        { accountId: residentId, type: 'EARN', amount: 580, balanceAfter: 580, title: '欢迎积分与历史公益记录', referenceKey: `welcome-earn:${residentId}` },
        { accountId: residentId, type: 'SPEND', amount: -220, balanceAfter: 360, title: '历史权益兑换', referenceKey: `welcome-spend:${residentId}` },
      ],
    });
  }

  async updateResidentProfile(residentId: string, input: { nickname?: string; avatarUrl?: string; phone?: string }) {
    return this.prisma.resident.update({
      where: { id: residentId },
      data: {
        ...(input.nickname?.trim() ? { nickname: input.nickname.trim().slice(0, 30) } : {}),
        ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl || null } : {}),
        ...(input.phone !== undefined ? { phone: input.phone || null } : {}),
      },
    });
  }

  async createAdmin(input: { username: string; password: string; displayName: string; roleCode: string; phone?: string }) {
    const role = await this.prisma.adminRole.findUnique({ where: { code: input.roleCode } });
    if (!role) throw new UnauthorizedException({ code: 'ROLE_NOT_FOUND', message: '角色不存在。' });
    return this.prisma.adminUser.create({
      data: {
        username: input.username,
        passwordHash: await hashPassword(input.password),
        displayName: input.displayName,
        phone: input.phone,
        roleId: role.id,
      },
      include: { role: true },
    });
  }
}