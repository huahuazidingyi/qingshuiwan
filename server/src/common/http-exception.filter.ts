import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const reply = ctx.getResponse<FastifyReply>();
    const request = ctx.getRequest<FastifyRequest>();
    const status = exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const exceptionResponse = exception instanceof HttpException ? exception.getResponse() : null;
    const body = typeof exceptionResponse === 'string' ? { message: exceptionResponse } : (exceptionResponse as Record<string, unknown> | null);
    const nestedError = body?.error as Record<string, unknown> | undefined;
    const message = String(body?.message ?? nestedError?.message ?? (status === 500 ? '服务器开小差了，请稍后重试。' : '请求失败。'));
    const code = String(body?.code ?? nestedError?.code ?? (status === 500 ? 'INTERNAL_ERROR' : 'REQUEST_FAILED'));

    if (status >= 500) this.logger.error(exception instanceof Error ? exception.stack : String(exception));

    reply.status(status).send({
      error: {
        code,
        message,
        ...(body?.details ? { details: body.details } : {}),
      },
      requestId: request.id,
    });
  }
}