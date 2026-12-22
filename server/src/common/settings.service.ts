import { Injectable } from '@nestjs/common';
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

  async get<T>(key: string, fallback: T): Promise<T> {
    const row = await this.prisma.setting.findUnique({ where: { key } });
    return (row?.value as T | undefined) ?? fallback;
  }

  async set<T>(key: string, value: T): Promise<T> {
    await this.prisma.setting.upsert({ where: { key }, create: { key, value: value as never }, update: { value: value as never } });
    return value;
  }

  getInteractionRules() {
    return this.get('interactionRules', DEFAULT_INTERACTION_RULES);
  }

  getSystemSettings() {
    return this.get('system', {
      communityName: '清水湾社区',
      hotline: '0574-8888 0123',
      reviewPost: '开启',
      pointsEnabled: '开启',
      dataDays: '365',
    });
  }
}