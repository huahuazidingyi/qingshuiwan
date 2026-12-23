import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from './prisma.service.js';

export const DEFAULT_INTERACTION_RULES = {
  likeThreshold: 5,
  likePoints: 5,
  commentThreshold: 3,
  commentPoints: 5,
};

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async get<T>(key: string, fallback: T, db: Prisma.TransactionClient = this.prisma): Promise<T> {
    const row = await db.setting.findUnique({ where: { key } });
    return (row?.value as T | undefined) ?? fallback;
  }

  async set<T>(key: string, value: T, db: Prisma.TransactionClient = this.prisma): Promise<T> {
    await db.setting.upsert({ where: { key }, create: { key, value: value as never }, update: { value: value as never } });
    return value;
  }

  getInteractionRules(db?: Prisma.TransactionClient) {
    return this.get('interactionRules', DEFAULT_INTERACTION_RULES, db);
  }

  getHiddenHomeEntries() {
    return this.get<string[]>('hiddenHomeEntries', []);
  }

  getSystemSettings(db?: Prisma.TransactionClient) {
    return this.get('system', {
      communityName: '清水湾社区',
      hotline: '0574-8888 0123',
      reviewPost: '开启',
      pointsEnabled: '开启',
      dataDays: '365',
    }, db);
  }
}