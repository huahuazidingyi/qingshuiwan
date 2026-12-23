import type { FastifyReply } from 'fastify';

export const ADMIN_COOKIE = 'qsw_admin_session';
export const RESIDENT_TOKEN_PREFIX = 'Bearer ';

export type AdminPrincipal = {
  id: string;
  username: string;
  displayName: string;
  role: { code: string; name: string; permissions: string[] };
  sessionId: string;
};

export type ResidentProfile = {
  id: string;
  nickname: string;
  avatarUrl: string | null;
  phone: string | null;
};

export type ResidentPrincipal = ResidentProfile & {
  sessionId: string;
};

export type AuthenticatedRequest = {
  id?: string;
  headers: Record<string, string | string[] | undefined>;
  cookies?: Record<string, string | undefined>;
  admin?: AdminPrincipal;
  resident?: ResidentPrincipal;
  ip?: string;
  body?: unknown;
  query?: unknown;
  params?: Record<string, string>;
  method?: string;
  url?: string;
};

export function setAdminCookie(reply: FastifyReply, token: string, expiresAt: Date) {
  reply.setCookie(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.ADMIN_COOKIE_SECURE === 'true',
    path: '/',
    expires: expiresAt,
  });
}

export function clearAdminCookie(reply: FastifyReply) {
  reply.clearCookie(ADMIN_COOKIE, { path: '/' });
}

export function getClientIp(request: AuthenticatedRequest): string {
  const forwarded = request.headers['x-forwarded-for'];
  const first = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  return (first?.split(',')[0] ?? request.ip ?? 'unknown').trim();
}
