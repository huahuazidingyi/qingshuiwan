import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { AdminGuard } from '../auth/admin.guard.js';
import { ResidentGuard } from '../auth/resident.guard.js';
import type { AuthenticatedRequest } from '../common/http.js';

@Injectable()
export class AnyPrincipalGuard implements CanActivate {
  constructor(private readonly adminGuard: AdminGuard, private readonly residentGuard: ResidentGuard) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const cookieHeader = request.headers.cookie;
    const authorization = request.headers.authorization;
    const hasCookie = Boolean(request.cookies?.qsw_admin_session || cookieHeader);
    const hasBearer = Boolean((Array.isArray(authorization) ? authorization[0] : authorization)?.startsWith('Bearer '));
    if (hasCookie) {
      try { return await this.adminGuard.canActivate(context); } catch { /* try resident session */ }
    }
    if (hasBearer) {
      try { return await this.residentGuard.canActivate(context); } catch { /* fall through */ }
    }
    throw new UnauthorizedException({ code: 'AUTH_REQUIRED', message: '请先登录后再上传文件。' });
  }
}
