import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from './prisma.service.js';

export type AuditInput = {
  actorType: 'ADMIN' | 'RESIDENT' | 'SYSTEM';
  actorId: string;
  actorName: string;
  action: string;
  targetType?: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
  requestId?: string;
};

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async write(input: AuditInput, db: Prisma.TransactionClient = this.prisma) {
    return db.auditLog.create({
      data: {
        ...input,
        metadata: input.metadata as never,
      },
    });
  }
}