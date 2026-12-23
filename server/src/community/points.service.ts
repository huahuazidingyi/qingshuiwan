import { BadRequestException, Injectable } from '@nestjs/common';
import { LedgerType, Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma.service.js';

type AwardInput = {
  residentId: string;
  amount: number;
  title: string;
  referenceType?: string;
  referenceId?: string;
  referenceKey: string;
  type?: LedgerType;
};

@Injectable()
export class PointsService {
  constructor(private readonly prisma: PrismaService) {}

  private async assertEnabled(tx: Prisma.TransactionClient) {
    const setting = await tx.setting.findUnique({ where: { key: 'system' }, select: { value: true } });
    const value = setting?.value;
    if (value && typeof value === 'object' && !Array.isArray(value) && value.pointsEnabled === '关闭') {
      throw new BadRequestException({ code: 'POINTS_DISABLED', message: '积分功能已暂停，请稍后重试。' });
    }
  }

  async ensureAccount(tx: Prisma.TransactionClient, residentId: string) {
    return tx.pointAccount.upsert({
      where: { residentId },
      create: { residentId, balance: 0, totalEarned: 0, totalSpent: 0 },
      update: {},
    });
  }

  async award(tx: Prisma.TransactionClient, input: AwardInput) {
    if (!Number.isInteger(input.amount) || input.amount <= 0) {
      throw new BadRequestException({ code: 'POINTS_INVALID', message: '奖励积分必须为正整数。' });
    }
    await this.assertEnabled(tx);
    await this.ensureAccount(tx, input.residentId);
    const account = await tx.pointAccount.update({
      where: { residentId: input.residentId },
      data: {
        balance: { increment: input.amount },
        totalEarned: { increment: input.amount },
        version: { increment: 1 },
      },
    });
    const entry = await tx.pointLedgerEntry.create({
      data: {
        accountId: input.residentId,
        type: input.type ?? LedgerType.EARN,
        amount: input.amount,
        balanceAfter: account.balance,
        title: input.title,
        referenceType: input.referenceType,
        referenceId: input.referenceId,
        referenceKey: input.referenceKey,
      },
    });
    return { account, entry };
  }

  async spend(tx: Prisma.TransactionClient, input: Omit<AwardInput, 'type'>) {
    if (!Number.isInteger(input.amount) || input.amount <= 0) {
      throw new BadRequestException({ code: 'POINTS_INVALID', message: '扣减积分必须为正整数。' });
    }
    await this.assertEnabled(tx);
    await this.ensureAccount(tx, input.residentId);
    const result = await tx.pointAccount.updateMany({
      where: { residentId: input.residentId, balance: { gte: input.amount } },
      data: {
        balance: { decrement: input.amount },
        totalSpent: { increment: input.amount },
        version: { increment: 1 },
      },
    });
    if (result.count !== 1) {
      throw new BadRequestException({ code: 'POINTS_INSUFFICIENT', message: '可用积分不足。' });
    }
    const account = await tx.pointAccount.findUniqueOrThrow({ where: { residentId: input.residentId } });
    const entry = await tx.pointLedgerEntry.create({
      data: {
        accountId: input.residentId,
        type: LedgerType.SPEND,
        amount: -input.amount,
        balanceAfter: account.balance,
        title: input.title,
        referenceType: input.referenceType,
        referenceId: input.referenceId,
        referenceKey: input.referenceKey,
      },
    });
    return { account, entry };
  }

  async adjust(
    tx: Prisma.TransactionClient,
    input: {
      residentId: string;
      amount: number;
      title: string;
      referenceType?: string;
      referenceId?: string;
      referenceKey: string;
    },
  ) {
    if (!Number.isInteger(input.amount) || input.amount === 0) {
      throw new BadRequestException({ code: 'POINTS_INVALID', message: '调整积分必须为非零整数。' });
    }
    await this.assertEnabled(tx);
    await this.ensureAccount(tx, input.residentId);
    if (input.amount > 0) {
      const account = await tx.pointAccount.update({
        where: { residentId: input.residentId },
        data: {
          balance: { increment: input.amount },
          totalEarned: { increment: input.amount },
          version: { increment: 1 },
        },
      });
      const entry = await tx.pointLedgerEntry.create({
        data: {
          accountId: input.residentId,
          type: LedgerType.ADJUSTMENT,
          amount: input.amount,
          balanceAfter: account.balance,
          title: input.title,
          referenceType: input.referenceType,
          referenceId: input.referenceId,
          referenceKey: input.referenceKey,
        },
      });
      return { account, entry };
    }
    const deducted = Math.abs(input.amount);
    const result = await tx.pointAccount.updateMany({
      where: { residentId: input.residentId, balance: { gte: deducted } },
      data: {
        balance: { decrement: deducted },
        totalSpent: { increment: deducted },
        version: { increment: 1 },
      },
    });
    if (result.count !== 1) {
      throw new BadRequestException({ code: 'POINTS_INSUFFICIENT', message: '可用积分不足。' });
    }
    const account = await tx.pointAccount.findUniqueOrThrow({ where: { residentId: input.residentId } });
    const entry = await tx.pointLedgerEntry.create({
      data: {
        accountId: input.residentId,
        type: LedgerType.ADJUSTMENT,
        amount: input.amount,
        balanceAfter: account.balance,
        title: input.title,
        referenceType: input.referenceType,
        referenceId: input.referenceId,
        referenceKey: input.referenceKey,
      },
    });
    return { account, entry };
  }

  async history(residentId: string, take = 100) {
    return this.prisma.pointLedgerEntry.findMany({
      where: { accountId: residentId },
      orderBy: { createdAt: 'desc' },
      take,
    });
  }
}