import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AccountStatus,
  ActivityStatus,
  ActivityType,
  EnrollmentStatus,
  FeedbackStatus,
  ModerationStatus,
  NeedStatus,
  Prisma,
  RewardOrderStatus,
} from '@prisma/client';
import type { AdminPrincipal } from '../common/http.js';
import { AuditService } from '../common/audit.service.js';
import { dateLabel } from '../common/date.js';
import { hashPassword } from '../common/crypto.js';
import { IdempotencyService } from '../common/idempotency.service.js';
import { PrismaService } from '../common/prisma.service.js';
import { sanitizePlainText, sanitizeRichText } from '../common/sanitize.js';
import { SettingsService, DEFAULT_INTERACTION_RULES } from '../common/settings.service.js';
import { PointsService } from '../community/points.service.js';
import {
  mapActivity, mapBanner, mapFeedback, mapNeed, mapNotice, mapPost, mapReward,
  mapOrder, mapService, mapTopic,
} from '../community/community-mapper.js';

type AdminCtx = { idempotencyKey?: string; requestId?: string };
type JsonRecord = Record<string, unknown>;

export const moderationToEnum: Record<string, ModerationStatus> = {
  待审核: 'PENDING', 已发布: 'PUBLISHED', 已驳回: 'REJECTED', 已下架: 'OFFLINE',
};
export const needToEnum: Record<string, NeedStatus> = {
  待审核: 'PENDING_REVIEW', 待响应: 'PENDING_RESPONSE', 处理中: 'PROCESSING',
  已完成: 'COMPLETED', 已驳回: 'REJECTED', 已下架: 'OFFLINE',
};
export const activityTypeToEnum: Record<string, ActivityType> = {
  志愿活动: 'VOLUNTEER', 文化活动: 'CULTURAL',
};
export const activityStatusToEnum: Record<string, ActivityStatus> = {
  报名中: 'SIGNUP', 节目征集中: 'PROGRAM_CALL', 已结束: 'ENDED',
};
export const feedbackToEnum: Record<string, FeedbackStatus> = {
  待处理: 'PENDING', 处理中: 'PROCESSING', 已回复: 'REPLIED', 已归档: 'ARCHIVED',
};

const text = (value: unknown, fallback = '', max = 200) =>
  sanitizePlainText(String(value ?? fallback)).slice(0, max);
const int = (value: unknown, fallback = 0) => {
  const number = Number(value ?? fallback);
  return Number.isFinite(number) ? Math.trunc(number) : fallback;
};
const jsonArray = (value: unknown): Prisma.InputJsonValue =>
  (Array.isArray(value) ? value : []) as Prisma.InputJsonValue;

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly idempotency: IdempotencyService,
    private readonly settings: SettingsService,
    private readonly points: PointsService,
  ) {}

  private auditWrite(
    actor: AdminPrincipal,
    action: string,
    targetType: string,
    targetId: string | undefined,
    ctx: AdminCtx,
    metadata?: JsonRecord,
  ) {
    return this.audit.write({
      actorType: 'ADMIN', actorId: actor.id, actorName: actor.displayName,
      action, targetType, targetId, requestId: ctx.requestId, metadata,
    });
  }

  private async audited<T>(
    actor: AdminPrincipal,
    action: string,
    targetType: string,
    targetId: string | undefined,
    ctx: AdminCtx,
    callback: () => Promise<T>,
    metadata?: JsonRecord,
  ): Promise<T> {
    const result = await callback();
    await this.auditWrite(actor, action, targetType, targetId, ctx, metadata);
    return result;
  }

  async createService(input: JsonRecord, actor: AdminPrincipal, ctx: AdminCtx) {
    return this.idempotency.execute('admin:service:create', ctx.idempotencyKey, input, async tx => {
      const row = await tx.service.create({
        data: {
          title: text(input.title, '', 100),
          category: text(input.category, '社区服务', 50),
          description: text(input.description, '', 2000),
          timeText: text(input.time ?? input.timeText, '', 100),
          location: text(input.location, '', 200),
          points: int(input.points),
          capacity: int(input.capacity),
          duration: text(input.duration, '', 50),
          requirements: jsonArray(input.requirements),
          image: typeof input.image === 'string' && input.image ? input.image : null,
          isCustom: true,
        },
        include: { _count: { select: { enrollments: { where: { status: { not: 'CANCELLED' } } } } } },
      });
      return mapService(row);
    }).then(async row => {
      await this.auditWrite(actor, 'SERVICE_CREATED', 'SERVICE', row.id, ctx, { title: row.title });
      return row;
    });
  }
  async updateService(id: string, input: JsonRecord, actor: AdminPrincipal, ctx: AdminCtx) {
    return this.idempotency.execute('admin:service:update', ctx.idempotencyKey, { id, input }, async tx => {
      const existing = await tx.service.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException({ code: 'SERVICE_NOT_FOUND', message: '未找到该服务。' });
      const row = await tx.service.update({
        where: { id },
        data: {
          ...(typeof input.active === 'boolean' ? { active: input.active } : {}),
          ...(input.title !== undefined ? { title: text(input.title, '', 100) } : {}),
          ...(input.category !== undefined ? { category: text(input.category, '', 50) } : {}),
          ...(input.description !== undefined ? { description: text(input.description, '', 2000) } : {}),
          ...(input.time !== undefined || input.timeText !== undefined ? { timeText: text(input.time ?? input.timeText, '', 100) } : {}),
          ...(input.location !== undefined ? { location: text(input.location, '', 200) } : {}),
          ...(input.points !== undefined ? { points: int(input.points) } : {}),
          ...(input.capacity !== undefined ? { capacity: int(input.capacity) } : {}),
          ...(input.duration !== undefined ? { duration: text(input.duration, '', 50) } : {}),
          ...(input.requirements !== undefined ? { requirements: jsonArray(input.requirements) } : {}),
          ...(input.image !== undefined ? { image: input.image ? String(input.image) : null } : {}),
        },
        include: { _count: { select: { enrollments: { where: { status: { not: 'CANCELLED' } } } } } },
      });
      return mapService(row);
    }).then(async row => {
      await this.auditWrite(actor, 'SERVICE_UPDATED', 'SERVICE', id, ctx, { title: row.title, active: row.active });
      return row;
    });
  }

  async deleteService(id: string, actor: AdminPrincipal, ctx: AdminCtx) {
    return this.idempotency.execute('admin:service:delete', ctx.idempotencyKey, { id }, async tx => {
      const existing = await tx.service.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException({ code: 'SERVICE_NOT_FOUND', message: '未找到该服务。' });
      const count = await tx.serviceEnrollment.count({ where: { serviceId: id } });
      if (count > 0) {
        await tx.service.update({ where: { id }, data: { active: false } });
        return { id, deactivated: true, message: '存在报名记录，服务已下架但已保留历史数据。' };
      }
      await tx.service.delete({ where: { id } });
      return { id, deactivated: false, message: '服务已删除。' };
    }).then(async row => {
      await this.auditWrite(actor, row.deactivated ? 'SERVICE_OFFLINED' : 'SERVICE_DELETED', 'SERVICE', id, ctx);
      return row;
    });
  }

  async createReward(input: JsonRecord, actor: AdminPrincipal, ctx: AdminCtx) {
    return this.idempotency.execute('admin:reward:create', ctx.idempotencyKey, input, async tx => {
      const stock = Math.max(0, int(input.stock));
      const row = await tx.reward.create({
        data: {
          title: text(input.title, '', 100),
          category: text(input.category, '合作商家', 50),
          provider: text(input.provider, '', 100),
          points: Math.max(0, int(input.points)),
          stock, initialStock: stock,
          description: text(input.description, '', 2000),
          rules: jsonArray(input.rules),
          image: input.image ? String(input.image) : null,
          icon: input.icon ? String(input.icon) : null,
          isCustom: true,
        },
      });
      return mapReward(row);
    }).then(async row => {
      await this.auditWrite(actor, 'REWARD_CREATED', 'REWARD', row.id, ctx, { title: row.title });
      return row;
    });
  }

  async updateReward(id: string, input: JsonRecord, actor: AdminPrincipal, ctx: AdminCtx) {
    return this.idempotency.execute('admin:reward:update', ctx.idempotencyKey, { id, input }, async tx => {
      const existing = await tx.reward.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException({ code: 'REWARD_NOT_FOUND', message: '未找到该兑换权益。' });
      const row = await tx.reward.update({
        where: { id },
        data: {
          ...(typeof input.active === 'boolean' ? { active: input.active } : {}),
          ...(input.title !== undefined ? { title: text(input.title, '', 100) } : {}),
          ...(input.category !== undefined ? { category: text(input.category, '', 50) } : {}),
          ...(input.provider !== undefined ? { provider: text(input.provider, '', 100) } : {}),
          ...(input.points !== undefined ? { points: Math.max(0, int(input.points)) } : {}),
          ...(input.stock !== undefined ? { stock: Math.max(0, int(input.stock)) } : {}),
          ...(input.description !== undefined ? { description: text(input.description, '', 2000) } : {}),
          ...(input.rules !== undefined ? { rules: jsonArray(input.rules) } : {}),
          ...(input.image !== undefined ? { image: input.image ? String(input.image) : null } : {}),
          ...(input.icon !== undefined ? { icon: input.icon ? String(input.icon) : null } : {}),
        },
      });
      return mapReward(row);
    }).then(async row => {
      await this.auditWrite(actor, 'REWARD_UPDATED', 'REWARD', id, ctx, { title: row.title, active: row.active });
      return row;
    });
  }

  async deleteReward(id: string, actor: AdminPrincipal, ctx: AdminCtx) {
    return this.idempotency.execute('admin:reward:delete', ctx.idempotencyKey, { id }, async tx => {
      const existing = await tx.reward.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException({ code: 'REWARD_NOT_FOUND', message: '未找到该兑换权益。' });
      const count = await tx.rewardOrder.count({ where: { rewardId: id } });
      if (count > 0) {
        await tx.reward.update({ where: { id }, data: { active: false } });
        return { id, deactivated: true, message: '存在兑换记录，权益已下架但已保留历史数据。' };
      }
      await tx.reward.delete({ where: { id } });
      return { id, deactivated: false, message: '权益已删除。' };
    }).then(async row => {
      await this.auditWrite(actor, row.deactivated ? 'REWARD_OFFLINED' : 'REWARD_DELETED', 'REWARD', id, ctx);
      return row;
    });
  }
  async createTopic(input: JsonRecord, actor: AdminPrincipal, ctx: AdminCtx) {
    return this.idempotency.execute('admin:topic:create', ctx.idempotencyKey, input, async tx => {
      const options = Array.isArray(input.options) ? input.options as Array<{ label?: unknown; votes?: unknown }> : [];
      const row = await tx.topic.create({
        data: {
          title: text(input.title, '', 100),
          tag: text(input.tag, '社区议事', 30),
          description: text(input.description, '', 2000),
          deadline: text(input.deadline, '', 50),
          multiple: Boolean(input.multiple), isCustom: true,
          options: {
            create: options.filter(item => item.label).map(item => ({
              label: text(item.label, '', 100),
              votes: Math.max(0, int(item.votes)),
            })),
          },
        },
        include: { options: true, _count: { select: { votes: true } } },
      });
      return mapTopic(row);
    }).then(async row => {
      await this.auditWrite(actor, 'TOPIC_CREATED', 'TOPIC', row.id, ctx, { title: row.title });
      return row;
    });
  }

  async updateTopic(id: string, input: JsonRecord, actor: AdminPrincipal, ctx: AdminCtx) {
    return this.idempotency.execute('admin:topic:update', ctx.idempotencyKey, { id, input }, async tx => {
      const existing = await tx.topic.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException({ code: 'TOPIC_NOT_FOUND', message: '未找到该议题。' });
      if (Array.isArray(input.options)) {
        const incoming = input.options as Array<{ id?: string; label?: unknown; votes?: unknown }>;
        const keptIds = incoming.filter(item => item.id).map(item => String(item.id));
        await tx.topicOption.deleteMany({ where: { topicId: id, id: { notIn: keptIds } } });
        for (const option of incoming.filter(item => item.label)) {
          if (option.id) {
            await tx.topicOption.update({
              where: { id: String(option.id) },
              data: {
                label: text(option.label, '', 100),
                ...(option.votes !== undefined ? { votes: Math.max(0, int(option.votes)) } : {}),
              },
            });
          } else {
            await tx.topicOption.create({
              data: { topicId: id, label: text(option.label, '', 100), votes: Math.max(0, int(option.votes)) },
            });
          }
        }
      }
      const row = await tx.topic.update({
        where: { id },
        data: {
          ...(input.title !== undefined ? { title: text(input.title, '', 100) } : {}),
          ...(input.tag !== undefined ? { tag: text(input.tag, '', 30) } : {}),
          ...(input.description !== undefined ? { description: text(input.description, '', 2000) } : {}),
          ...(input.deadline !== undefined ? { deadline: text(input.deadline, '', 50) } : {}),
          ...(input.multiple !== undefined ? { multiple: Boolean(input.multiple) } : {}),
        },
        include: { options: true, _count: { select: { votes: true } } },
      });
      return mapTopic(row);
    }).then(async row => {
      await this.auditWrite(actor, 'TOPIC_UPDATED', 'TOPIC', id, ctx, { title: row.title });
      return row;
    });
  }

  async deleteTopic(id: string, actor: AdminPrincipal, ctx: AdminCtx) {
    return this.idempotency.execute('admin:topic:delete', ctx.idempotencyKey, { id }, async tx => {
      const existing = await tx.topic.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException({ code: 'TOPIC_NOT_FOUND', message: '未找到该议题。' });
      const count = await tx.topicVote.count({ where: { topicId: id } });
      if (count > 0) {
        await tx.topic.update({ where: { id }, data: { active: false } });
        return { id, deactivated: true, message: '存在投票记录，议题已下架但已保留历史数据。' };
      }
      await tx.topic.delete({ where: { id } });
      return { id, deactivated: false, message: '议题已删除。' };
    }).then(async row => {
      await this.auditWrite(actor, row.deactivated ? 'TOPIC_OFFLINED' : 'TOPIC_DELETED', 'TOPIC', id, ctx);
      return row;
    });
  }
  async saveBanner(input: JsonRecord & { id?: string }, actor: AdminPrincipal, ctx: AdminCtx) {
    const id = typeof input.id === 'string' ? input.id : undefined;
    return this.idempotency.execute('admin:banner:save', ctx.idempotencyKey, input, async tx => {
      const data = {
        title: text(input.title, '', 120),
        cover: String(input.cover ?? ''),
        source: text(input.source, '清水湾社区', 80),
        publishDate: String(input.publishDate ?? dateLabel()).slice(0, 20),
        content: sanitizeRichText(String(input.content ?? '')),
        published: input.published !== false,
      };
      if (id) {
        const existing = await tx.bannerArticle.findUnique({ where: { id } });
        if (!existing) throw new NotFoundException({ code: 'BANNER_NOT_FOUND', message: '未找到该首页图文。' });
        return tx.bannerArticle.update({ where: { id }, data });
      }
      const count = await tx.bannerArticle.count();
      return tx.bannerArticle.create({ data: { ...data, sortOrder: count } });
    }).then(async row => {
      await this.auditWrite(actor, id ? 'BANNER_UPDATED' : 'BANNER_CREATED', 'BANNER_ARTICLE', row.id, ctx, { title: row.title });
      return mapBanner(row);
    });
  }

  async deleteBanner(id: string, actor: AdminPrincipal, ctx: AdminCtx) {
    return this.idempotency.execute('admin:banner:delete', ctx.idempotencyKey, { id }, async tx => {
      const existing = await tx.bannerArticle.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException({ code: 'BANNER_NOT_FOUND', message: '未找到该首页图文。' });
      await tx.bannerArticle.delete({ where: { id } });
      return { id, message: '首页图文已删除。' };
    }).then(async row => {
      await this.auditWrite(actor, 'BANNER_DELETED', 'BANNER_ARTICLE', id, ctx);
      return row;
    });
  }

  async reorderBanners(orderedIds: string[], actor: AdminPrincipal, ctx: AdminCtx) {
    return this.idempotency.execute('admin:banner:reorder', ctx.idempotencyKey, { orderedIds }, async tx => {
      const ids = orderedIds.map(String);
      await Promise.all(ids.map((id, index) => tx.bannerArticle.update({ where: { id }, data: { sortOrder: index } })));
      return { ok: true, message: '轮播顺序已更新。' };
    }).then(async row => {
      await this.auditWrite(actor, 'BANNER_REORDERED', 'BANNER_ARTICLE', undefined, ctx, { orderedIds });
      return row;
    });
  }

  async createActivity(input: JsonRecord, actor: AdminPrincipal, ctx: AdminCtx) {
    return this.idempotency.execute('admin:activity:create', ctx.idempotencyKey, input, async tx => {
      const row = await tx.activity.create({
        data: {
          title: text(input.title, '', 120),
          type: activityTypeToEnum[String(input.type)] ?? ActivityType.VOLUNTEER,
          description: text(input.description, '', 4000),
          date: text(input.date, '', 50),
          location: text(input.location, '', 200),
          quota: Math.max(0, int(input.quota)),
          points: Math.max(0, int(input.points)),
          costPoints: Math.max(0, int(input.costPoints)),
          status: activityStatusToEnum[String(input.status)] ?? ActivityStatus.SIGNUP,
          image: input.image ? String(input.image) : null,
          album: jsonArray(input.album),
          article: input.article ? sanitizeRichText(String(input.article)) : null,
          isCustom: true,
        },
        include: { _count: { select: { signups: true } } },
      });
      return mapActivity(row);
    }).then(async row => {
      await this.auditWrite(actor, 'ACTIVITY_CREATED', 'ACTIVITY', row.id, ctx, { title: row.title });
      return row;
    });
  }

  async updateActivity(id: string, input: JsonRecord, actor: AdminPrincipal, ctx: AdminCtx) {
    return this.idempotency.execute('admin:activity:update', ctx.idempotencyKey, { id, input }, async tx => {
      const existing = await tx.activity.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException({ code: 'ACTIVITY_NOT_FOUND', message: '未找到该活动。' });
      const row = await tx.activity.update({
        where: { id },
        data: {
          ...(input.title !== undefined ? { title: text(input.title, '', 120) } : {}),
          ...(input.type !== undefined ? { type: activityTypeToEnum[String(input.type)] ?? existing.type } : {}),
          ...(input.description !== undefined ? { description: text(input.description, '', 4000) } : {}),
          ...(input.date !== undefined ? { date: text(input.date, '', 50) } : {}),
          ...(input.location !== undefined ? { location: text(input.location, '', 200) } : {}),
          ...(input.quota !== undefined ? { quota: Math.max(0, int(input.quota)) } : {}),
          ...(input.points !== undefined ? { points: Math.max(0, int(input.points)) } : {}),
          ...(input.costPoints !== undefined ? { costPoints: Math.max(0, int(input.costPoints)) } : {}),
          ...(input.status !== undefined ? { status: activityStatusToEnum[String(input.status)] ?? existing.status } : {}),
          ...(input.image !== undefined ? { image: input.image ? String(input.image) : null } : {}),
          ...(input.album !== undefined ? { album: jsonArray(input.album) } : {}),
          ...(input.article !== undefined ? { article: input.article ? sanitizeRichText(String(input.article)) : null } : {}),
        },
        include: { _count: { select: { signups: true } } },
      });
      return mapActivity(row);
    }).then(async row => {
      await this.auditWrite(actor, 'ACTIVITY_UPDATED', 'ACTIVITY', id, ctx, { title: row.title });
      return row;
    });
  }

  async saveActivityArticle(id: string, article: string, actor: AdminPrincipal, ctx: AdminCtx) {
    return this.idempotency.execute('admin:activity:article', ctx.idempotencyKey, { id, article }, async tx => {
      const existing = await tx.activity.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException({ code: 'ACTIVITY_NOT_FOUND', message: '未找到该活动。' });
      return tx.activity.update({ where: { id }, data: { article: sanitizeRichText(article) } });
    }).then(async row => {
      await this.auditWrite(actor, 'ACTIVITY_ARTICLE_SAVED', 'ACTIVITY', id, ctx);
      return mapActivity(row);
    });
  }
  async replyFeedback(id: string, input: JsonRecord, actor: AdminPrincipal, ctx: AdminCtx) {
    return this.idempotency.execute('admin:feedback:reply', ctx.idempotencyKey, { id, input }, async tx => {
      const existing = await tx.feedback.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException({ code: 'FEEDBACK_NOT_FOUND', message: '未找到该意见反馈。' });
      const status = feedbackToEnum[String(input.status ?? '已回复')] ?? FeedbackStatus.REPLIED;
      const row = await tx.feedback.update({
        where: { id },
        data: { reply: text(input.reply, '', 2000), status },
      });
      return mapFeedback(row);
    }).then(async row => {
      await this.auditWrite(actor, 'FEEDBACK_REPLIED', 'FEEDBACK', id, ctx);
      return row;
    });
  }

  async deleteFeedback(id: string, actor: AdminPrincipal, ctx: AdminCtx) {
    return this.idempotency.execute('admin:feedback:delete', ctx.idempotencyKey, { id }, async tx => {
      const existing = await tx.feedback.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException({ code: 'FEEDBACK_NOT_FOUND', message: '未找到该意见反馈。' });
      await tx.feedback.delete({ where: { id } });
      return { id, message: '意见反馈已删除。' };
    }).then(async row => {
      await this.auditWrite(actor, 'FEEDBACK_DELETED', 'FEEDBACK', id, ctx);
      return row;
    });
  }

  async reviewPost(id: string, statusLabel: string, actor: AdminPrincipal, ctx: AdminCtx) {
    const status = moderationToEnum[statusLabel];
    if (!status) throw new BadRequestException({ code: 'INVALID_REVIEW_STATUS', message: '审核状态不正确。' });
    return this.idempotency.execute('admin:post:review', ctx.idempotencyKey, { id, status }, async tx => {
      const existing = await tx.post.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException({ code: 'POST_NOT_FOUND', message: '未找到该动态。' });
      const row = await tx.post.update({
        where: { id }, data: { status }, include: { comments: { orderBy: { createdAt: 'asc' } } },
      });
      return mapPost(row);
    }).then(async row => {
      await this.auditWrite(actor, `POST_${status}`, 'POST', id, ctx);
      return row;
    });
  }

  async reviewComment(id: string, statusLabel: string, actor: AdminPrincipal, ctx: AdminCtx) {
    const status = moderationToEnum[statusLabel];
    if (!status) throw new BadRequestException({ code: 'INVALID_REVIEW_STATUS', message: '审核状态不正确。' });
    return this.idempotency.execute('admin:comment:review', ctx.idempotencyKey, { id, status }, async tx => {
      const existing = await tx.comment.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException({ code: 'COMMENT_NOT_FOUND', message: '未找到该评论。' });
      const row = await tx.comment.update({ where: { id }, data: { status } });
      return { id: row.id, postId: row.postId, status: statusLabel };
    }).then(async row => {
      await this.auditWrite(actor, `COMMENT_${status}`, 'COMMENT', id, ctx);
      return row;
    });
  }

  async reviewNeed(id: string, input: JsonRecord, actor: AdminPrincipal, ctx: AdminCtx) {
    const statusLabel = String(input.status ?? '');
    const status = needToEnum[statusLabel];
    if (!status) throw new BadRequestException({ code: 'INVALID_NEED_STATUS', message: '需求状态不正确。' });
    return this.idempotency.execute('admin:need:review', ctx.idempotencyKey, { id, input }, async tx => {
      const existing = await tx.serviceNeed.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException({ code: 'NEED_NOT_FOUND', message: '未找到该服务需求。' });
      const row = await tx.serviceNeed.update({
        where: { id },
        data: {
          status,
          ...(input.points !== undefined ? { points: Math.max(0, int(input.points)) } : {}),
        },
      });
      return mapNeed(row);
    }).then(async row => {
      await this.auditWrite(actor, `NEED_${status}`, 'SERVICE_NEED', id, ctx, { status: row.status });
      return row;
    });
  }

  async completeEnrollment(id: string, actor: AdminPrincipal, ctx: AdminCtx) {
    const result = await this.idempotency.execute('admin:enrollment:complete', ctx.idempotencyKey, { id }, async tx => {
      const enrollment = await tx.serviceEnrollment.findUnique({
        where: { id }, include: { service: true, resident: true },
      });
      if (!enrollment) throw new NotFoundException({ code: 'ENROLLMENT_NOT_FOUND', message: '未找到该服务报名记录。' });
      if (enrollment.status === EnrollmentStatus.COMPLETED) {
        return { id: enrollment.id, completed: true, pointsAwarded: enrollment.pointsAwarded, message: '该服务记录已完成。' };
      }
      if (enrollment.status === EnrollmentStatus.CANCELLED) {
        throw new ConflictException({ code: 'ENROLLMENT_CANCELLED', message: '已取消的报名不能结算。' });
      }
      const points = Math.max(0, enrollment.service.points);
      const updated = await tx.serviceEnrollment.updateMany({
        where: { id, status: EnrollmentStatus.REGISTERED },
        data: { status: EnrollmentStatus.COMPLETED, pointsAwarded: points, completedAt: new Date() },
      });
      if (!updated.count) throw new ConflictException({ code: 'ENROLLMENT_CHANGED', message: '报名状态已变更，请刷新后重试。' });
      if (points > 0) {
        await this.points.award(tx, {
          residentId: enrollment.residentId, amount: points, title: `志愿服务：${enrollment.service.title}`,
          referenceType: 'SERVICE_ENROLLMENT', referenceId: enrollment.id,
          referenceKey: `service-enrollment:${enrollment.id}`,
        });
      }
      return { id: enrollment.id, completed: true, pointsAwarded: points, message: `服务已完成，已发放 ${points} 积分。` };
    });
    await this.auditWrite(actor, 'ENROLLMENT_COMPLETED', 'SERVICE_ENROLLMENT', id, ctx, { pointsAwarded: result.pointsAwarded });
    return result;
  }

  async redeemOrder(input: JsonRecord, actor: AdminPrincipal, ctx: AdminCtx) {
    return this.idempotency.execute('admin:order:redeem', ctx.idempotencyKey, input, async tx => {
      const code = input.code ? String(input.code).trim() : '';
      const orderId = input.orderId ? String(input.orderId) : '';
      const order = await tx.rewardOrder.findFirst({
        where: code ? { code } : { id: orderId },
        include: { reward: true, resident: true },
      });
      if (!order) throw new NotFoundException({ code: 'ORDER_NOT_FOUND', message: '未找到该兑换记录。' });
      if (order.status === RewardOrderStatus.USED) {
        throw new ConflictException({ code: 'ORDER_ALREADY_USED', message: '该兑换码已核销。' });
      }
      if (order.status === RewardOrderStatus.CANCELLED) {
        throw new ConflictException({ code: 'ORDER_CANCELLED', message: '该兑换记录已取消。' });
      }
      const updated = await tx.rewardOrder.updateMany({
        where: { id: order.id, status: RewardOrderStatus.UNUSED },
        data: { status: RewardOrderStatus.USED, usedAt: new Date() },
      });
      if (!updated.count) throw new ConflictException({ code: 'ORDER_STATUS_CHANGED', message: '兑换记录状态已变更，请刷新后重试。' });
      await this.audit.write({
        actorType: 'ADMIN', actorId: actor.id, actorName: actor.displayName,
        action: 'ORDER_REDEEMED', targetType: 'REWARD_ORDER', targetId: order.id,
        requestId: ctx.requestId, metadata: { orderNo: order.orderNo },
      }, tx);
      return { ...mapOrder({ ...order, status: RewardOrderStatus.USED }), message: '兑换码核销成功。' };
    }, Prisma.TransactionIsolationLevel.ReadCommitted);
  }

  async saveInteractionRules(input: JsonRecord, actor: AdminPrincipal, ctx: AdminCtx) {
    return this.idempotency.execute('admin:rules:save', ctx.idempotencyKey, input, async () => {
      const rules = {
        likeThreshold: Math.max(0, int(input.likeThreshold, DEFAULT_INTERACTION_RULES.likeThreshold)),
        likePoints: Math.max(0, int(input.likePoints, DEFAULT_INTERACTION_RULES.likePoints)),
        commentThreshold: Math.max(0, int(input.commentThreshold, DEFAULT_INTERACTION_RULES.commentThreshold)),
        commentPoints: Math.max(0, int(input.commentPoints, DEFAULT_INTERACTION_RULES.commentPoints)),
      };
      await this.settings.set('interactionRules', rules);
      return rules;
    }).then(async rules => {
      await this.auditWrite(actor, 'INTERACTION_RULES_SAVED', 'SETTING', 'interactionRules', ctx, rules);
      return rules;
    });
  }

  async listNotices() {
    const rows = await this.prisma.notice.findMany({ orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }] });
    return rows.map(mapNotice);
  }

  async createNotice(input: JsonRecord, actor: AdminPrincipal, ctx: AdminCtx) {
    return this.idempotency.execute('admin:notice:create', ctx.idempotencyKey, input, async tx => {
      const status = text(input.status, '草稿', 20);
      const row = await tx.notice.create({
        data: {
          title: text(input.title, '', 120),
          content: sanitizeRichText(String(input.content ?? '')).slice(0, 20000),
          status,
          publishedAt: status === '已发布' ? new Date() : null,
        },
      });
      return mapNotice(row);
    }).then(async row => {
      await this.auditWrite(actor, 'NOTICE_CREATED', 'NOTICE', row.id, ctx, { title: row.title });
      return row;
    });
  }

  async updateNotice(id: string, input: JsonRecord, actor: AdminPrincipal, ctx: AdminCtx) {
    return this.idempotency.execute('admin:notice:update', ctx.idempotencyKey, { id, input }, async tx => {
      const existing = await tx.notice.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException({ code: 'NOTICE_NOT_FOUND', message: '未找到该通知。' });
      const status = input.status !== undefined ? text(input.status, '草稿', 20) : existing.status;
      const row = await tx.notice.update({
        where: { id },
        data: {
          ...(input.title !== undefined ? { title: text(input.title, '', 120) } : {}),
          ...(input.content !== undefined ? { content: sanitizeRichText(String(input.content ?? '')).slice(0, 20000) } : {}),
          status,
          ...(status === '已发布' && !existing.publishedAt ? { publishedAt: new Date() } : {}),
          ...(status !== '已发布' ? { publishedAt: null } : {}),
        },
      });
      return mapNotice(row);
    }).then(async row => {
      await this.auditWrite(actor, 'NOTICE_UPDATED', 'NOTICE', id, ctx, { title: row.title });
      return row;
    });
  }

  async deleteNotice(id: string, actor: AdminPrincipal, ctx: AdminCtx) {
    return this.idempotency.execute('admin:notice:delete', ctx.idempotencyKey, { id }, async tx => {
      const existing = await tx.notice.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException({ code: 'NOTICE_NOT_FOUND', message: '未找到该通知。' });
      await tx.notice.delete({ where: { id } });
      return { id, message: '通知已删除。' };
    }).then(async row => {
      await this.auditWrite(actor, 'NOTICE_DELETED', 'NOTICE', id, ctx);
      return row;
    });
  }

  async listResidents(query: { keyword?: string; status?: string } = {}) {
    const keyword = (query.keyword ?? '').trim().slice(0, 50);
    const status = query.status && Object.values(AccountStatus).includes(query.status as AccountStatus)
      ? query.status as AccountStatus : undefined;
    const rows = await this.prisma.resident.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(keyword ? { OR: [{ nickname: { contains: keyword, mode: 'insensitive' } }, { phone: { contains: keyword } }] } : {}),
      },
      include: { account: true, _count: { select: { enrollments: true, orders: true, posts: true } } },
      orderBy: { createdAt: 'desc' },
      take: 500,
    });
    return rows.map(resident => ({
      id: resident.id, name: resident.nickname, nickname: resident.nickname,
      phone: resident.phone ?? '', status: resident.status, role: '认证居民',
      points: resident.account?.balance ?? 0, totalEarned: resident.account?.totalEarned ?? 0,
      totalSpent: resident.account?.totalSpent ?? 0, joinedAt: dateLabel(resident.createdAt),
      enrollmentCount: resident._count.enrollments, orderCount: resident._count.orders, postCount: resident._count.posts,
    }));
  }

  async updateResidentStatus(id: string, statusValue: unknown, actor: AdminPrincipal, ctx: AdminCtx) {
    const raw = String(statusValue ?? '');
    const status = raw === '禁用' || raw === '已停用' ? AccountStatus.DISABLED
      : raw === '正常' ? AccountStatus.ACTIVE : raw as AccountStatus;
    if (!Object.values(AccountStatus).includes(status)) {
      throw new BadRequestException({ code: 'INVALID_ACCOUNT_STATUS', message: '居民账号状态不正确。' });
    }
    return this.idempotency.execute('admin:resident:status', ctx.idempotencyKey, { id, status }, async tx => {
      const existing = await tx.resident.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException({ code: 'RESIDENT_NOT_FOUND', message: '未找到该居民。' });
      const row = await tx.resident.update({ where: { id }, data: { status } });
      if (status === AccountStatus.DISABLED) {
        await tx.residentSession.deleteMany({ where: { residentId: id } });
      }
      return { id: row.id, status: row.status, message: status === AccountStatus.ACTIVE ? '居民账号已启用。' : '居民账号已停用。' };
    }).then(async row => {
      await this.auditWrite(actor, 'RESIDENT_STATUS_UPDATED', 'RESIDENT', id, ctx, { status: row.status });
      return row;
    });
  }

  async adjustResidentPoints(id: string, input: JsonRecord, actor: AdminPrincipal, ctx: AdminCtx) {
    const amount = int(input.amount);
    if (amount === 0 || Math.abs(amount) > 100000) {
      throw new BadRequestException({ code: 'POINTS_ADJUSTMENT_INVALID', message: '积分调整值必须为非零整数且不超过 100000。' });
    }
    const title = text(input.reason ?? input.title, '管理员积分调整', 100);
    return this.idempotency.execute('admin:resident:points', ctx.idempotencyKey, { id, amount, title }, async tx => {
      const resident = await tx.resident.findUnique({ where: { id } });
      if (!resident) throw new NotFoundException({ code: 'RESIDENT_NOT_FOUND', message: '未找到该居民。' });
      const result = await this.points.adjust(tx, {
        residentId: id, amount, title, referenceType: 'ADMIN_ADJUSTMENT',
        referenceKey: ctx.idempotencyKey ? `admin-adjust:${ctx.idempotencyKey}` : `admin-adjust:${Date.now()}`,
      });
      return { residentId: id, balance: result.account.balance, amount, message: '积分已调整。' };
    }).then(async row => {
      await this.auditWrite(actor, 'RESIDENT_POINTS_ADJUSTED', 'RESIDENT', id, ctx, { amount, reason: title });
      return row;
    });
  }
  async listAdmins() {
    const rows = await this.prisma.adminUser.findMany({ include: { role: true }, orderBy: { createdAt: 'asc' } });
    return rows.map(admin => ({
      id: admin.id, username: admin.username, name: admin.displayName, displayName: admin.displayName,
      phone: admin.phone ?? '', status: admin.status, role: admin.role.name, roleCode: admin.role.code,
      roleId: admin.roleId, lastLoginAt: admin.lastLoginAt?.toISOString() ?? null,
      createdAt: admin.createdAt.toISOString(),
    }));
  }

  async listRoles() {
    const rows = await this.prisma.adminRole.findMany({
      include: { _count: { select: { users: true } } }, orderBy: { createdAt: 'asc' },
    });
    return rows.map(role => ({
      id: role.id, code: role.code, name: role.name,
      permissions: Array.isArray(role.permissions) ? role.permissions : [],
      userCount: role._count.users,
    }));
  }

  async createAdmin(input: JsonRecord, actor: AdminPrincipal, ctx: AdminCtx) {
    const username = text(input.username, '', 50).toLowerCase();
    const password = String(input.password ?? '');
    if (!username || password.length < 6) {
      throw new BadRequestException({ code: 'ADMIN_INPUT_INVALID', message: '账号不能为空，密码至少 6 位。' });
    }
    return this.idempotency.execute('admin:user:create', ctx.idempotencyKey, { ...input, password: undefined }, async tx => {
      const duplicate = await tx.adminUser.findUnique({ where: { username } });
      if (duplicate) throw new ConflictException({ code: 'ADMIN_USERNAME_EXISTS', message: '管理员账号已存在。' });
      const role = await tx.adminRole.findUnique({ where: { code: String(input.roleCode ?? 'ADMIN') } });
      if (!role) throw new BadRequestException({ code: 'ROLE_NOT_FOUND', message: '请选择有效的角色。' });
      const row = await tx.adminUser.create({
        data: {
          username, passwordHash: await hashPassword(password),
          displayName: text(input.displayName ?? input.name, username, 50),
          phone: input.phone ? text(input.phone, '', 30) : null,
          roleId: role.id,
        }, include: { role: true },
      });
      return { id: row.id, username: row.username, name: row.displayName, displayName: row.displayName, role: row.role.name, status: row.status };
    }).then(async row => {
      await this.auditWrite(actor, 'ADMIN_USER_CREATED', 'ADMIN_USER', row.id, ctx, { username: row.username, role: row.role });
      return row;
    });
  }

  async updateAdminStatus(id: string, statusValue: unknown, actor: AdminPrincipal, ctx: AdminCtx) {
    const raw = String(statusValue ?? '');
    const status = raw === '禁用' || raw === '已停用' ? AccountStatus.DISABLED
      : raw === '正常' ? AccountStatus.ACTIVE : raw as AccountStatus;
    if (!Object.values(AccountStatus).includes(status)) {
      throw new BadRequestException({ code: 'INVALID_ACCOUNT_STATUS', message: '管理员账号状态不正确。' });
    }
    if (id === actor.id && status === AccountStatus.DISABLED) {
      throw new BadRequestException({ code: 'CANNOT_DISABLE_SELF', message: '不能停用当前登录账号。' });
    }
    return this.idempotency.execute('admin:user:status', ctx.idempotencyKey, { id, status }, async tx => {
      const existing = await tx.adminUser.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException({ code: 'ADMIN_NOT_FOUND', message: '未找到该管理员。' });
      const row = await tx.adminUser.update({ where: { id }, data: { status } });
      if (status === AccountStatus.DISABLED) await tx.adminSession.deleteMany({ where: { adminId: id } });
      return { id: row.id, status: row.status, message: status === AccountStatus.ACTIVE ? '管理员已启用。' : '管理员已停用。' };
    }).then(async row => {
      await this.auditWrite(actor, 'ADMIN_STATUS_UPDATED', 'ADMIN_USER', id, ctx, { status: row.status });
      return row;
    });
  }

  async deleteAdmin(id: string, actor: AdminPrincipal, ctx: AdminCtx) {
    if (id === actor.id) throw new BadRequestException({ code: 'CANNOT_DELETE_SELF', message: '不能删除当前登录账号。' });
    return this.idempotency.execute('admin:user:delete', ctx.idempotencyKey, { id }, async tx => {
      const existing = await tx.adminUser.findUnique({ where: { id }, include: { role: true } });
      if (!existing) throw new NotFoundException({ code: 'ADMIN_NOT_FOUND', message: '未找到该管理员。' });
      if (existing.role.code === 'SUPER_ADMIN') {
        const count = await tx.adminUser.count({ where: { roleId: existing.roleId, status: AccountStatus.ACTIVE } });
        if (count <= 1) throw new ConflictException({ code: 'LAST_SUPER_ADMIN', message: '不能删除最后一个启用的超级管理员。' });
      }
      await tx.adminUser.delete({ where: { id } });
      return { id, message: '管理员已删除。' };
    }).then(async row => {
      await this.auditWrite(actor, 'ADMIN_USER_DELETED', 'ADMIN_USER', id, ctx);
      return row;
    });
  }

  async resetAdminPassword(id: string, passwordValue: unknown, actor: AdminPrincipal, ctx: AdminCtx) {
    const password = String(passwordValue ?? '');
    if (password.length < 6) throw new BadRequestException({ code: 'PASSWORD_INVALID', message: '密码至少 6 位。' });
    return this.idempotency.execute('admin:user:reset-password', ctx.idempotencyKey, { id }, async tx => {
      const existing = await tx.adminUser.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException({ code: 'ADMIN_NOT_FOUND', message: '未找到该管理员。' });
      await tx.adminUser.update({ where: { id }, data: { passwordHash: await hashPassword(password) } });
      await tx.adminSession.deleteMany({ where: { adminId: id } });
      return { id, message: '密码已重置，旧会话已失效。' };
    }).then(async row => {
      await this.auditWrite(actor, 'ADMIN_PASSWORD_RESET', 'ADMIN_USER', id, ctx);
      return row;
    });
  }

  async listAuditLogs(query: { action?: string; actorId?: string; page?: string; pageSize?: string } = {}) {
    const page = Math.max(1, int(query.page, 1));
    const pageSize = Math.min(100, Math.max(1, int(query.pageSize, 30)));
    const where = {
      ...(query.action ? { action: { contains: query.action, mode: 'insensitive' as const } } : {}),
      ...(query.actorId ? { actorId: query.actorId } : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.auditLog.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
      this.prisma.auditLog.count({ where }),
    ]);
    return {
      items: rows.map(row => ({
        id: row.id, actorType: row.actorType, actorId: row.actorId, actorName: row.actorName,
        action: row.action, targetType: row.targetType, targetId: row.targetId,
        detail: row.metadata ?? {}, requestId: row.requestId,
        createdAt: row.createdAt.toISOString(), date: dateLabel(row.createdAt),
      })),
      page, pageSize, total,
    };
  }

  async getHomeConfig() {
    return { hiddenEntries: await this.settings.getHiddenHomeEntries() };
  }

  async saveHomeConfig(input: JsonRecord) {
    const allowed = new Set(['care', 'neighborhood', 'activities', 'volunteer', 'exchange', 'feedback']);
    if (!Array.isArray(input.hiddenEntries) || input.hiddenEntries.some(value => typeof value !== 'string' || !allowed.has(value))) {
      throw new BadRequestException({ code: 'INVALID_HOME_ENTRIES', message: '快捷入口配置无效。' });
    }
    const hiddenEntries = await this.settings.set('hiddenHomeEntries', [...new Set(input.hiddenEntries as string[])]);
    return { hiddenEntries };
  }

  async getSettings() {
    const [system, interactionRules] = await Promise.all([
      this.settings.getSystemSettings(),
      this.settings.getInteractionRules(),
    ]);
    return { system, interactionRules };
  }

  async saveSettings(input: JsonRecord, actor: AdminPrincipal, ctx: AdminCtx) {
    return this.idempotency.execute('admin:settings:save', ctx.idempotencyKey, input, async tx => {
      const system = (input.system ?? input) as Record<string, unknown>;
      const data = {
        communityName: text(system.communityName, '清水湾社区', 80),
        hotline: text(system.hotline, '', 50),
        reviewPost: text(system.reviewPost, '开启', 20),
        pointsEnabled: text(system.pointsEnabled, '开启', 20),
        dataDays: String(system.dataDays ?? '365').slice(0, 10),
        announcement: text(system.announcement, '', 500),
      };
      await this.settings.set('system', data, tx);
      let interactionRules = await tx.setting.findUnique({ where: { key: 'interactionRules' } }).then(row => row?.value ?? DEFAULT_INTERACTION_RULES);
      if (input.interactionRules && typeof input.interactionRules === 'object') {
        const rulesInput = input.interactionRules as JsonRecord;
        const rules = {
          likeThreshold: Math.max(0, int(rulesInput.likeThreshold, DEFAULT_INTERACTION_RULES.likeThreshold)),
          likePoints: Math.max(0, int(rulesInput.likePoints, DEFAULT_INTERACTION_RULES.likePoints)),
          commentThreshold: Math.max(0, int(rulesInput.commentThreshold, DEFAULT_INTERACTION_RULES.commentThreshold)),
          commentPoints: Math.max(0, int(rulesInput.commentPoints, DEFAULT_INTERACTION_RULES.commentPoints)),
        };
        interactionRules = await this.settings.set('interactionRules', rules, tx);
      }
      await this.audit.write({
        actorType: 'ADMIN', actorId: actor.id, actorName: actor.displayName,
        action: 'SETTINGS_SAVED', targetType: 'SETTING', targetId: 'system', requestId: ctx.requestId,
      }, tx);
      return { system: data, interactionRules };
    });
  }
}