import { BadGatewayException, Injectable, UnauthorizedException } from '@nestjs/common';
import { AccountStatus } from '@prisma/client';
import { createOpaqueToken, hashPassword, hashToken, verifyPassword } from '../common/crypto.js';
import { PrismaService } from '../common/prisma.service.js';
import type { AdminPrincipal, ResidentProfile } from '../common/http.js';

const ADMIN_SESSION_DAYS = 7;
const RESIDENT_SESSION_DAYS = 30;
const WECHAT_TOKEN_REFRESH_MARGIN_SECONDS = 60;

type WechatSessionResponse = {
  openid?: string;
  unionid?: string;
  errcode?: number;
  errmsg?: string;
};

type WechatAccessTokenResponse = {
  access_token?: string;
  expires_in?: number;
  errcode?: number;
  errmsg?: string;
};

type WechatPhoneResponse = {
  errcode?: number;
  errmsg?: string;
  phone_info?: {
    phoneNumber?: string;
    purePhoneNumber?: string;
    countryCode?: string;
  };
};

export function describeWechatPhoneFailure(errcode?: number, errmsg?: string): { code: string; message: string } {
  const suffix = typeof errcode === 'number' ? `（微信错误码 ${errcode}）` : '';
  switch (errcode) {
    case 48001:
      return { code: 'WECHAT_PHONE_UNAUTHORIZED', message: '当前小程序尚未获得手机号快捷验证权限，请确认已完成微信认证且已开通该能力。' };
    case 45011:
      return { code: 'WECHAT_PHONE_RATE_LIMITED', message: '手机号授权请求过于频繁，请稍后再试。' };
    case 40029:
    case 40163:
      return { code: 'WECHAT_PHONE_CODE_INVALID', message: '手机号授权已失效，请重新授权。' };
    case 40013:
      return { code: 'WECHAT_APPID_INVALID', message: '小程序微信身份配置不一致，请联系管理员检查 AppID。' };
    case -1:
      return { code: 'WECHAT_PHONE_UNAVAILABLE', message: '微信服务繁忙，请稍后重试。' };
    default:
      return { code: 'WECHAT_PHONE_FAILED', message: `微信手机号授权失败${suffix}${errmsg ? `：${errmsg}` : '，请重新授权。'}` };
  }
}

@Injectable()
export class AuthService {
  private wechatAccessTokenCache?: { value: string; expiresAt: number };
  private wechatAccessTokenPending?: Promise<string>;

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

  /**
   * Only establishes a resident session after both credentials from a user gesture are verified:
   * the mini-program login code yields openid, and the getPhoneNumber code yields the real phone.
   */
  async loginResidentWithWechatPhone(input: { code: string; phoneCode: string; nickname?: string }) {
    const appid = process.env.WECHAT_APPID;
    const secret = process.env.WECHAT_SECRET;
    if (!appid || !secret) {
      throw new BadGatewayException({ code: 'WECHAT_NOT_CONFIGURED', message: '微信登录尚未配置。' });
    }

    const wechatSession = await this.requestWechatSession(input.code, appid, secret);
    const phone = await this.requestWechatPhone(input.phoneCode, appid, secret);
    const openid = wechatSession.openid as string;
    const nickname = input.nickname?.trim().slice(0, 30) || '';

    const existing = await this.prisma.resident.findUnique({ where: { openid } });
    if (existing && existing.status !== AccountStatus.ACTIVE) {
      throw new UnauthorizedException({ code: 'RESIDENT_DISABLED', message: '该居民账号已被停用。' });
    }

    const resident = existing
      ? await this.prisma.resident.update({
          where: { id: existing.id },
          data: {
            phone,
            ...(nickname ? { nickname } : {}),
            ...(wechatSession.unionid ? { unionid: wechatSession.unionid } : {}),
          },
        })
      : await this.prisma.resident.create({
          data: {
            openid,
            unionid: wechatSession.unionid,
            nickname: nickname || '社区居民',
            phone,
            account: { create: {} },
            progress: { create: {} },
          },
        });

    if (resident.status !== AccountStatus.ACTIVE) {
      throw new UnauthorizedException({ code: 'RESIDENT_DISABLED', message: '该居民账号已被停用。' });
    }

    const token = createOpaqueToken();
    const expiresAt = new Date(Date.now() + RESIDENT_SESSION_DAYS * 86_400_000);
    await this.prisma.residentSession.create({ data: { tokenHash: hashToken(token), residentId: resident.id, expiresAt } });
    return { token, expiresAt, resident: this.toResidentProfile(resident) };
  }

  async updateResidentProfile(residentId: string, input: { nickname?: string; avatarUrl?: string }) {
    const resident = await this.prisma.resident.update({
      where: { id: residentId },
      data: {
        ...(input.nickname?.trim() ? { nickname: input.nickname.trim().slice(0, 30) } : {}),
        ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl || null } : {}),
      },
    });
    return this.toResidentProfile(resident);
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

  private toResidentProfile(resident: { id: string; nickname: string; avatarUrl: string | null; phone: string | null }): ResidentProfile {
    return {
      id: resident.id,
      nickname: resident.nickname,
      avatarUrl: resident.avatarUrl,
      phone: resident.phone,
    };
  }

  private async requestWechatSession(code: string, appid: string, secret: string): Promise<WechatSessionResponse & { openid: string }> {
    const url = new URL('https://api.weixin.qq.com/sns/jscode2session');
    url.searchParams.set('appid', appid);
    url.searchParams.set('secret', secret);
    url.searchParams.set('js_code', code);
    url.searchParams.set('grant_type', 'authorization_code');

    let response: Response;
    let payload: WechatSessionResponse;
    try {
      response = await fetch(url);
      payload = (await response.json()) as WechatSessionResponse;
    } catch {
      throw new BadGatewayException({ code: 'WECHAT_UNAVAILABLE', message: '暂时无法连接微信服务，请稍后重试。' });
    }

    if (!response.ok) {
      throw new BadGatewayException({ code: 'WECHAT_UNAVAILABLE', message: '暂时无法连接微信服务，请稍后重试。' });
    }
    if (!payload.openid || payload.errcode) {
      throw new UnauthorizedException({ code: 'WECHAT_LOGIN_FAILED', message: '微信登录凭证无效，请重新尝试。' });
    }
    return { ...payload, openid: payload.openid };
  }

  private async requestWechatAccessToken(appid: string, secret: string): Promise<string> {
    let response: Response;
    let payload: WechatAccessTokenResponse;
    try {
      response = await fetch('https://api.weixin.qq.com/cgi-bin/stable_token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ grant_type: 'client_credential', appid, secret, force_refresh: false }),
      });
      payload = (await response.json()) as WechatAccessTokenResponse;
    } catch {
      throw new BadGatewayException({ code: 'WECHAT_UNAVAILABLE', message: '暂时无法连接微信服务，请稍后重试。' });
    }

    if (!response.ok || !payload.access_token || !payload.expires_in || payload.expires_in <= 0) {
      throw new BadGatewayException({ code: 'WECHAT_ACCESS_TOKEN_FAILED', message: '微信服务暂时不可用，请稍后重试。' });
    }

    const ttlSeconds = Math.max(0, payload.expires_in - WECHAT_TOKEN_REFRESH_MARGIN_SECONDS);
    this.wechatAccessTokenCache = {
      value: payload.access_token,
      expiresAt: Date.now() + ttlSeconds * 1000,
    };
    return payload.access_token;
  }

  private async getWechatAccessToken(appid: string, secret: string, forceRefresh = false): Promise<string> {
    if (!forceRefresh && this.wechatAccessTokenCache && this.wechatAccessTokenCache.expiresAt > Date.now()) {
      return this.wechatAccessTokenCache.value;
    }
    if (!forceRefresh && this.wechatAccessTokenPending) {
      return this.wechatAccessTokenPending;
    }

    const request = this.requestWechatAccessToken(appid, secret);
    this.wechatAccessTokenPending = request;
    try {
      return await request;
    } finally {
      if (this.wechatAccessTokenPending === request) this.wechatAccessTokenPending = undefined;
    }
  }

  private async requestWechatPhone(phoneCode: string, appid: string, secret: string): Promise<string> {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const accessToken = await this.getWechatAccessToken(appid, secret, attempt > 0);
      const url = new URL('https://api.weixin.qq.com/wxa/business/getuserphonenumber');
      url.searchParams.set('access_token', accessToken);

      let response: Response;
      let payload: WechatPhoneResponse;
      try {
        response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: phoneCode }),
        });
        payload = (await response.json()) as WechatPhoneResponse;
      } catch {
        throw new BadGatewayException({ code: 'WECHAT_UNAVAILABLE', message: '暂时无法连接微信服务，请稍后重试。' });
      }

      if (attempt === 0 && [40001, 40014, 42001].includes(payload.errcode ?? 0)) {
        this.wechatAccessTokenCache = undefined;
        continue;
      }
      if (!response.ok) {
        throw new BadGatewayException({ code: 'WECHAT_UNAVAILABLE', message: '微信服务暂时不可用，请稍后重试。' });
      }
      if (payload.errcode !== 0) {
        throw new BadGatewayException(describeWechatPhoneFailure(payload.errcode, payload.errmsg));
      }

      const phone = String(payload.phone_info?.purePhoneNumber || payload.phone_info?.phoneNumber || '').trim();
      if (!/^\+?\d{6,20}$/.test(phone)) {
        throw new BadGatewayException({ code: 'WECHAT_PHONE_MISSING', message: '未获取到有效的微信手机号，请重新授权。' });
      }
      return phone;
    }

    throw new BadGatewayException({ code: 'WECHAT_PHONE_FAILED', message: '手机号授权已失效，请重新授权。' });
  }
}