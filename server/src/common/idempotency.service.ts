import { ConflictException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { createHash } from 'node:crypto';
import { PrismaService } from './prisma.service.js';

@Injectable()
export class IdempotencyService {
  constructor(private readonly prisma: PrismaService) {}

  async execute<T>(
    scope: string,
    key: string | undefined,
    input: unknown,
    callback: (tx: Prisma.TransactionClient) => Promise<T>,
    isolationLevel?: Prisma.TransactionIsolationLevel,
  ): Promise<T> {
    if (!key) return this.prisma.$transaction(callback, isolationLevel ? { isolationLevel } : undefined);
    if (key.length > 120) throw new ConflictException({ code: 'IDEMPOTENCY_KEY_INVALID', message: '幂等键长度不正确。' });

    const requestHash = createHash('sha256').update(JSON.stringify(input ?? {})).digest('hex');
    const existing = await this.prisma.idempotencyRecord.findUnique({ where: { scope_key: { scope, key } } });
    if (existing) return this.readExisting<T>(existing, requestHash);

    try {
      return await this.prisma.$transaction(async tx => {
        await tx.idempotencyRecord.create({
          data: {
            scope,
            key,
            requestHash,
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
          },
        });
        const result = await callback(tx);
        await tx.idempotencyRecord.update({
          where: { scope_key: { scope, key } },
          data: { statusCode: 200, responseBody: (result ?? {}) as Prisma.InputJsonValue },
        });
        return result;
      }, { isolationLevel: isolationLevel ?? Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const record = await this.prisma.idempotencyRecord.findUnique({ where: { scope_key: { scope, key } } });
        if (record) return this.readExisting<T>(record, requestHash);
      }
      throw error;
    }
  }

  private readExisting<T>(record: { requestHash: string; responseBody: Prisma.JsonValue | null }, requestHash: string): T {
    if (record.requestHash !== requestHash) {
      throw new ConflictException({ code: 'IDEMPOTENCY_KEY_REUSED', message: '同一幂等键不能用于不同请求。' });
    }
    if (record.responseBody === null) {
      throw new ConflictException({ code: 'REQUEST_IN_PROGRESS', message: '请求正在处理中，请稍后重试。' });
    }
    return record.responseBody as T;
  }
}