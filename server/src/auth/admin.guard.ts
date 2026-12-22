import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import type { AuthenticatedRequest } from '../common/http.js';
import { ADMIN_COOKIE } from '../common/http.js';
import { hashToken } from '../common/crypto.js';
import { PrismaService } from '../common/prisma.service.js';

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const cookieHeader = request.headers.cookie;
    const cookies = request.cookies ?? Object.fromEntries(
      (Array.isArray(cookieHeader) ? cookieHeader.join(';') : cookieHeader ?? '')
        .split(';')
        .map(part => part.trim().split('='))
        .filter(pair => pair.length >= 2)
        .map(([key, ...rest]) => [key, decodeURIComponent(rest.join('='))]),
    );
    const token = cookies[ADMIN_COOKIE];
    if (!token) throw new UnauthorizedException({ code: 'ADMIN_AUTH_REQUIRED', message: '请先登录管理后台。' });

    const session = await this.prisma.adminSession.findUnique({
      where: { tokenHash: hashToken(token) },
      include: { admin: { include: { role: true } } },
    });
    if (!session || session.expiresAt <= new Date() || session.admin.status !== 'ACTIVE') {
      throw new UnauthorizedException({ code: 'ADMIN_SESSION_INVALID', message: '登录状态已失效，请重新登录。' });
    }

    request.admin = {
      id: session.admin.id,
      username: session.admin.username,
      displayName: session.admin.displayName,
      sessionId: session.id,
      role: {
        code: session.admin.role.code,
        name: session.admin.role.name,
        permissions: Array.isArray(session.admin.role.permissions) ? (session.admin.role.permissions as string[]) : [],
      },
    };
    void this.prisma.adminSession.update({ where: { id: session.id }, data: { lastUsedAt: new Date() } }).catch(() => undefined);
    return true;
  }
}