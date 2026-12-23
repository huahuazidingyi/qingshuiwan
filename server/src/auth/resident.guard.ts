import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import type { AuthenticatedRequest } from '../common/http.js';
import { hashToken } from '../common/crypto.js';
import { PrismaService } from '../common/prisma.service.js';

@Injectable()
export class ResidentGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authorization = request.headers.authorization;
    const header = Array.isArray(authorization) ? authorization[0] : authorization;
    const token = header?.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!token) throw new UnauthorizedException({ code: 'RESIDENT_AUTH_REQUIRED', message: '请先登录居民端。' });

    const session = await this.prisma.residentSession.findUnique({
      where: { tokenHash: hashToken(token) },
      include: { resident: true },
    });
    if (!session || session.expiresAt <= new Date() || session.resident.status !== 'ACTIVE') {
      throw new UnauthorizedException({ code: 'RESIDENT_SESSION_INVALID', message: '登录状态已失效，请重新登录。' });
    }

    request.resident = {
      id: session.resident.id,
      nickname: session.resident.nickname,
      avatarUrl: session.resident.avatarUrl,
      phone: session.resident.phone,
      sessionId: session.id,
    };
    void this.prisma.residentSession.update({ where: { id: session.id }, data: { lastUsedAt: new Date() } }).catch(() => undefined);
    return true;
  }
}
