import 'reflect-metadata';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import fastifyCookie from '@fastify/cookie';
import fastifyCors from '@fastify/cors';
import fastifyHelmet from '@fastify/helmet';
import { randomUUID } from 'node:crypto';
import { AppModule } from './app.module.js';
import { HttpExceptionFilter } from './common/http-exception.filter.js';
import { PrismaService } from './common/prisma.service.js';
import { ResponseInterceptor } from './common/response.interceptor.js';

async function bootstrap() {
  const adapter = new FastifyAdapter({
    genReqId: () => randomUUID(),
    trustProxy: true,
    bodyLimit: 11 * 1024 * 1024,
    logger: {
      level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
      redact: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]'],
    },
  });
  const app = await NestFactory.create<NestFastifyApplication>(AppModule, adapter, { bufferLogs: true });
  const origins = (process.env.APP_ORIGIN || 'http://localhost:5174,http://localhost:5173')
    .split(',').map(origin => origin.trim()).filter(Boolean);
  // pnpm can expose two Fastify type paths; these official plugins are runtime compatible.
  await app.register(fastifyCookie as never);
  await app.register(fastifyHelmet as never, {
    contentSecurityPolicy: process.env.NODE_ENV === 'production' ? undefined : false,
  });
  await app.register(fastifyCors as never, {
    origin: origins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key', 'X-Request-Id'],
    exposedHeaders: ['X-Request-Id'],
    maxAge: 86400,
  });

  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: false }));
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new ResponseInterceptor());

  const swaggerConfig = new DocumentBuilder()
    .setTitle('清水湾社区 API')
    .setDescription('管理后台与居民小程序共用的社区业务接口。')
    .setVersion('1.0.0')
    .addCookieAuth('qsw_admin_session')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, swaggerConfig), {
    swaggerOptions: { persistAuthorization: true },
  });

  app.enableShutdownHooks();
  await app.get(PrismaService).enableShutdownHooks(app);
  const port = Number(process.env.PORT || 3000);
  await app.listen(port, process.env.HOST || '0.0.0.0');
  Logger.log(`API listening on http://localhost:${port}/api/v1`, 'Bootstrap');
  Logger.log(`Swagger docs at http://localhost:${port}/api/docs`, 'Bootstrap');
}

void bootstrap();
