import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { AdminPrincipal, AuthenticatedRequest, ResidentPrincipal } from '../common/http.js';

export const CurrentAdmin = createParamDecorator((_data: unknown, ctx: ExecutionContext): AdminPrincipal => {
  return ctx.switchToHttp().getRequest<AuthenticatedRequest>().admin as AdminPrincipal;
});

export const CurrentResident = createParamDecorator((_data: unknown, ctx: ExecutionContext): ResidentPrincipal => {
  return ctx.switchToHttp().getRequest<AuthenticatedRequest>().resident as ResidentPrincipal;
});