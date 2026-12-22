import { BadRequestException } from '@nestjs/common';
import type { ZodType } from 'zod';

export function parseInput<T>(schema: ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input ?? {});
  if (!result.success) {
    throw new BadRequestException({
      code: 'VALIDATION_ERROR',
      message: result.error.issues[0]?.message ?? '请求参数不正确。',
      details: result.error.issues.map(issue => ({ path: issue.path.join('.'), message: issue.message })),
    });
  }
  return result.data;
}

export function requireText(value: unknown, label: string, max = 200): string {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) throw new BadRequestException(`${label}不能为空。`);
  if (text.length > max) throw new BadRequestException(`${label}不能超过 ${max} 个字符。`);
  return text;
}