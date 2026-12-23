import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  ActivityStatus, EnrollmentStatus, FeedbackStatus, ModerationStatus, NeedStatus, Prisma,
  RewardOrderStatus,
} from '@prisma/client';
import { createOrderCode, createOrderNo } from '../common/crypto.js';
import { dateLabel, shanghaiDayKey } from '../common/date.js';
import { IdempotencyService } from '../common/idempotency.service.js';
import { PrismaService } from '../common/prisma.service.js';
import { sanitizePlainText } from '../common/sanitize.js';
import { SettingsService } from '../common/settings.service.js';
import { PointsService } from './points.service.js';
import { mapOrder } from './community-mapper.js';

type Ctx = { idempotencyKey?: string };

@Injectable()
export class ResidentActionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly points: PointsService,
    private readonly idempotency: IdempotencyService,
    private readonly settings: SettingsService,
  ) {}

  enroll(residentId: string, serviceId: string, ctx: Ctx) {
    return this.idempotency.execute(`enroll:${residentId}`, ctx.idempotencyKey, { serviceId }, async tx => {
      await tx.$queryRaw`SELECT id FROM "Service" WHERE id = ${serviceId} FOR UPDATE`;
      const service = await tx.service.findFirst({ where: { id: serviceId, active: true } });
      if (!service) throw new NotFoundException({ code: 'SERVICE_NOT_FOUND', message: '未找到该服务项目。' });
      const count = await tx.serviceEnrollment.count({ where: { serviceId, status: { not: EnrollmentStatus.CANCELLED } } });
      if (count >= service.capacity) throw new BadRequestException({ code: 'SERVICE_FULL', message: '该服务名额已满。' });
      const existing = await tx.serviceEnrollment.findUnique({ where: { serviceId_residentId: { serviceId, residentId } } });
      if (existing) throw new BadRequestException({ code: 'ALREADY_ENROLLED', message: '您已报名该服务项目。' });
      const enrollment = await tx.serviceEnrollment.create({
        data: { serviceId, residentId, date: dateLabel(), status: EnrollmentStatus.REGISTERED },
      });
      return { message: '报名成功，请按活动时间到场参与。', enrollmentId: enrollment.id };
    }, Prisma.TransactionIsolationLevel.ReadCommitted);
  }

  completeService(residentId: string, serviceId: string, ctx: Ctx) {
    return this.idempotency.execute(`complete-service:${residentId}`, ctx.idempotencyKey, { serviceId }, async tx => {
      const enrollment = await tx.serviceEnrollment.findUnique({
        where: { serviceId_residentId: { serviceId, residentId } },
        include: { service: true },
      });
      if (!enrollment) throw new NotFoundException({ code: 'ENROLLMENT_NOT_FOUND', message: '未找到该服务报名记录。' });
      if (enrollment.status === EnrollmentStatus.COMPLETED) {
        throw new BadRequestException({ code: 'SERVICE_ALREADY_COMPLETED', message: '该服务已完成，请勿重复提交。' });
      }
      if (enrollment.status !== EnrollmentStatus.REGISTERED) {
        throw new BadRequestException({ code: 'ENROLLMENT_NOT_REGISTERED', message: '只有已报名的服务才能标记完成。' });
      }
      const updated = await tx.serviceEnrollment.updateMany({
        where: { id: enrollment.id, status: EnrollmentStatus.REGISTERED },
        data: { status: EnrollmentStatus.COMPLETED, completedAt: new Date(), pointsAwarded: enrollment.service.points },
      });
      if (!updated.count) throw new BadRequestException({ code: 'ENROLLMENT_CHANGED', message: '报名状态已变更，请刷新后重试。' });
      if (enrollment.service.points > 0) {
        await this.points.award(tx, {
          residentId, amount: enrollment.service.points, title: `志愿服务：${enrollment.service.title}`,
          referenceType: 'SERVICE_ENROLLMENT', referenceId: enrollment.id,
          referenceKey: `service-enrollment:${enrollment.id}`,
        });
      }
      return { message: `服务已完成，获得 ${enrollment.service.points} 积分。`, recordId: enrollment.id };
    });
  }

  redeem(residentId: string, rewardId: string, ctx: Ctx) {
    return this.idempotency.execute(`redeem:${residentId}`, ctx.idempotencyKey, { rewardId }, async tx => {
      const reward = await tx.reward.findFirst({ where: { id: rewardId, active: true } });
      if (!reward) throw new NotFoundException({ code: 'REWARD_NOT_FOUND', message: '未找到该兑换权益。' });
      if ((await this.settings.getSystemSettings(tx)).pointsEnabled === '关闭') {
        throw new BadRequestException({ code: 'POINTS_DISABLED', message: '积分兑换已暂停。' });
      }
      const stock = await tx.reward.updateMany({ where: { id: rewardId, active: true, points: reward.points, stock: { gt: 0 } }, data: { stock: { decrement: 1 } } });
      if (stock.count !== 1) throw new BadRequestException({ code: 'REWARD_OUT_OF_STOCK', message: '该权益已兑完。' });
      const orderId = createOrderNo();
      const order = await tx.rewardOrder.create({
        data: {
          orderNo: orderId, rewardId, residentId, pointsSpent: reward.points,
          code: createOrderCode('QSW'), date: dateLabel(), status: RewardOrderStatus.UNUSED,
        },
        include: { reward: true },
      });
      if (reward.points > 0) {
        await this.points.spend(tx, {
          residentId, amount: reward.points, title: `兑换：${reward.title}`,
          referenceType: 'REWARD_ORDER', referenceId: order.id, referenceKey: `reward-redeem:${order.id}`,
        });
      }
      return { message: `兑换成功，兑换码 ${order.code}。`, orderId: order.id, order: mapOrder(order) };
    });
  }

  markOrderUsed(residentId: string, orderId: string, ctx: Ctx) {
    return this.idempotency.execute(`order-use:${residentId}`, ctx.idempotencyKey, { orderId }, async tx => {
      const order = await tx.rewardOrder.findFirst({ where: { id: orderId, residentId } });
      if (!order) throw new NotFoundException({ code: 'ORDER_NOT_FOUND', message: '未找到兑换记录。' });
      if (order.status === RewardOrderStatus.USED) throw new BadRequestException({ code: 'ORDER_ALREADY_USED', message: '该兑换码已核销。' });
      await tx.rewardOrder.update({ where: { id: orderId }, data: { status: RewardOrderStatus.USED, usedAt: new Date() } });
      return { message: '兑换码已核销。' };
    });
  }

  castVote(residentId: string, topicId: string, optionIds: string[], ctx: Ctx) {
    return this.idempotency.execute(`vote:${residentId}`, ctx.idempotencyKey, { topicId, optionIds }, async tx => {
      const topic = await tx.topic.findFirst({ where: { id: topicId, active: true }, include: { options: true } });
      if (!topic) throw new NotFoundException({ code: 'TOPIC_NOT_FOUND', message: '未找到该议题。' });
      if (!Array.isArray(optionIds) || optionIds.length === 0) throw new BadRequestException('请选择投票选项。');
      if (new Set(optionIds).size !== optionIds.length) {
        throw new BadRequestException({ code: 'DUPLICATE_VOTE_OPTIONS', message: '同一个选项只能选择一次。' });
      }
      if (!topic.multiple && optionIds.length > 1) throw new BadRequestException('该议题仅支持单选。');
      if (!optionIds.every(id => topic.options.some(option => option.id === id))) {
        throw new BadRequestException({ code: 'OPTION_INVALID', message: '所选内容不属于该议题。' });
      }
      const exists = await tx.topicVote.findUnique({ where: { topicId_residentId: { topicId, residentId } } });
      if (exists) throw new BadRequestException({ code: 'ALREADY_VOTED', message: '您已投过该议题。' });
      await tx.topicVote.create({ data: { topicId, residentId, optionIds, date: dateLabel() } });
      await Promise.all(optionIds.map(id => tx.topicOption.update({ where: { id }, data: { votes: { increment: 1 } } })));
      return { message: '投票成功，感谢参与社区共建。' };
    });
  }

  claimDailyCheckIn(residentId: string, ctx: Ctx) {
    return this.idempotency.execute(`checkin:${residentId}`, ctx.idempotencyKey, {}, async tx => {
      const checkinDate = shanghaiDayKey();
      const exists = await tx.dailyCheckIn.findUnique({ where: { residentId_checkinDate: { residentId, checkinDate } } });
      if (exists) throw new BadRequestException({ code: 'ALREADY_CHECKED_IN', message: '今天已经签到过啦，明天再来。' });
      const checkin = await tx.dailyCheckIn.create({ data: { residentId, checkinDate, points: 5 } });
      await this.points.award(tx, {
        residentId, amount: 5, title: '每日签到',
        referenceType: 'DAILY_CHECKIN', referenceId: checkin.id,
        referenceKey: `checkin:${residentId}:${checkinDate}`,
      });
      return { message: '签到成功，获得 5 积分。', checkinDate };
    });
  }

  likePost(residentId: string, residentName: string, postId: string, ctx: Ctx) {
    return this.idempotency.execute(`like:${residentId}`, ctx.idempotencyKey, { postId }, async tx => {
      const post = await tx.post.findUnique({ where: { id: postId } });
      if (!post) throw new NotFoundException({ code: 'POST_NOT_FOUND', message: '未找到该动态。' });
      if (post.status !== ModerationStatus.PUBLISHED) throw new BadRequestException('该动态审核通过后才能点赞。');
      const existing = await tx.postLike.findUnique({ where: { postId_residentId: { postId, residentId } } });
      if (existing) throw new BadRequestException({ code: 'ALREADY_LIKED', message: '您已经点过赞了。' });
      await tx.postLike.create({ data: { postId, residentId } });
      await tx.post.update({ where: { id: postId }, data: { likes: { increment: 1 } } });
      const progress = await tx.interactionProgress.upsert({
        where: { residentId }, create: { residentId, likes: 1 }, update: { likes: { increment: 1 } },
      });
      const reward = await this.rewardInteractionTier(tx, residentId, 'likes', progress.likes, progress.rewardedLikeTiers);
      if (reward.tier > 0) {
        await tx.interactionProgress.update({ where: { residentId }, data: { rewardedLikeTiers: reward.tier } });
      }
      return { message: reward.points > 0 ? `已点赞，累计互动达标，获得 ${reward.points} 积分。` : '已点赞。' };
    });
  }

  addComment(residentId: string, residentName: string, postId: string, content: string, ctx: Ctx) {
    return this.idempotency.execute(`comment:${residentId}`, ctx.idempotencyKey, { postId, content }, async tx => {
      const text = sanitizePlainText(content);
      if (!text) throw new BadRequestException('请输入评论内容。');
      if (text.length > 200) throw new BadRequestException('评论不超过 200 字。');
      const post = await tx.post.findUnique({ where: { id: postId } });
      if (!post) throw new NotFoundException({ code: 'POST_NOT_FOUND', message: '未找到该动态。' });
      if (post.status !== ModerationStatus.PUBLISHED) throw new BadRequestException('该动态审核通过后才能评论。');
      const autoReview = (await this.settings.getSystemSettings()).reviewPost !== '开启';
      const status = autoReview ? ModerationStatus.PUBLISHED : ModerationStatus.PENDING;
      const comment = await tx.comment.create({ data: { postId, authorId: residentId, authorName: residentName, content: text, status } });
      const progress = await tx.interactionProgress.upsert({
        where: { residentId }, create: { residentId, comments: 1 }, update: { comments: { increment: 1 } },
      });
      const reward = await this.rewardInteractionTier(tx, residentId, 'comments', progress.comments, progress.rewardedCommentTiers);
      if (reward.tier > 0) {
        await tx.interactionProgress.update({ where: { residentId }, data: { rewardedCommentTiers: reward.tier } });
      }
      const message = status === ModerationStatus.PENDING ? '评论已提交，审核通过后展示。' : '评论已发布。';
      return { message: reward.points > 0 ? `${message}累计互动达标，获得 ${reward.points} 积分。` : message, commentId: comment.id, status };
    });
  }

  publishPost(residentId: string, residentName: string, content: string, image: string | undefined, ctx: Ctx) {
    return this.idempotency.execute(`post:${residentId}`, ctx.idempotencyKey, { content, image }, async tx => {
      const text = sanitizePlainText(content);
      if (!text) throw new BadRequestException('请输入动态内容。');
      if (text.length > 300) throw new BadRequestException('动态不超过 300 字。');
      const requiresReview = (await this.settings.getSystemSettings()).reviewPost !== '关闭';
      const status = requiresReview ? ModerationStatus.PENDING : ModerationStatus.PUBLISHED;
      const post = await tx.post.create({
        data: { authorId: residentId, authorName: residentName, content: text, image: image || null, date: dateLabel(), status },
      });
      return { message: requiresReview ? '动态已提交审核，通过后会在邻里动态中展示。' : '动态已发布。', postId: post.id, status };
    });
  }

  publishNeed(residentId: string, residentName: string, input: { category: string; title: string; description: string; expectTime: string; points: number }, ctx: Ctx) {
    return this.idempotency.execute(`need:${residentId}`, ctx.idempotencyKey, input, async tx => {
      if (!Number.isInteger(input.points) || input.points <= 0 || input.points > 1000) {
        throw new BadRequestException('请填写 1-1000 之间的有效积分。');
      }
      const need = await tx.serviceNeed.create({
        data: {
          category: input.category,
          title: sanitizePlainText(input.title).slice(0, 40),
          description: sanitizePlainText(input.description).slice(0, 1000),
          expectTime: input.expectTime,
          points: input.points,
          requesterId: residentId,
          requesterName: residentName,
          date: dateLabel(),
          status: NeedStatus.PENDING_REVIEW,
        },
      });
      return { message: '需求已提交，待社区审核后发布。', needId: need.id };
    });
  }

  respondNeed(residentId: string, residentName: string, needId: string, ctx: Ctx) {
    return this.idempotency.execute(`need-respond:${residentId}`, ctx.idempotencyKey, { needId }, async tx => {
      const need = await tx.serviceNeed.findUnique({ where: { id: needId } });
      if (!need) throw new NotFoundException({ code: 'NEED_NOT_FOUND', message: '未找到该需求。' });
      if (need.status !== NeedStatus.PENDING_RESPONSE) throw new BadRequestException('该需求已被响应或已关闭。');
      if (need.requesterId === residentId) throw new BadRequestException('不能响应自己发布的需求。');
      const updated = await tx.serviceNeed.updateMany({
        where: { id: needId, status: NeedStatus.PENDING_RESPONSE, requesterId: need.requesterId },
        data: { responderId: residentId, responderName: residentName, status: NeedStatus.PROCESSING },
      });
      if (!updated.count) throw new BadRequestException({ code: 'NEED_CHANGED', message: '需求状态已变更，请刷新后重试。' });
      return { message: '响应成功，已记录响应人。' };
    });
  }

  completeNeed(residentId: string, needId: string, image: string | undefined, note: string | undefined, ctx: Ctx) {
    return this.idempotency.execute(`need-complete:${residentId}`, ctx.idempotencyKey, { needId, image, note }, async tx => {
      const need = await tx.serviceNeed.findUnique({ where: { id: needId } });
      if (!need) throw new NotFoundException({ code: 'NEED_NOT_FOUND', message: '未找到该需求。' });
      if (need.status !== NeedStatus.PROCESSING) throw new BadRequestException('仅处理中的需求可标记完成。');
      if (need.responderId !== residentId) throw new BadRequestException('只有响应人可以标记完成。');
      const updated = await tx.serviceNeed.updateMany({
        where: { id: needId, status: NeedStatus.PROCESSING, responderId: residentId, points: need.points },
        data: { status: NeedStatus.COMPLETED, completionImage: image, completionNote: note ? sanitizePlainText(note).slice(0, 500) : null },
      });
      if (!updated.count) throw new BadRequestException({ code: 'NEED_CHANGED', message: '需求状态已变更，请刷新后重试。' });
      if (need.points > 0) {
        await this.points.award(tx, {
          residentId, amount: need.points, title: `乐龄服务：${need.title}`,
          referenceType: 'SERVICE_NEED', referenceId: need.id, referenceKey: `need-complete:${need.id}`,
        });
      }
      return { message: `服务已完成，获得 ${need.points} 积分。` };
    });
  }

  signupActivity(residentId: string, activityId: string, note: string | undefined, ctx: Ctx) {
    return this.idempotency.execute(`activity-signup:${residentId}`, ctx.idempotencyKey, { activityId, note }, async tx => {
      await tx.$queryRaw`SELECT id FROM "Activity" WHERE id = ${activityId} FOR UPDATE`;
      const activity = await tx.activity.findUnique({ where: { id: activityId } });
      if (!activity) throw new NotFoundException({ code: 'ACTIVITY_NOT_FOUND', message: '未找到该活动。' });
      if (activity.status === ActivityStatus.ENDED) throw new BadRequestException('该活动已结束。');
      const existing = await tx.activitySignup.findUnique({ where: { activityId_residentId: { activityId, residentId } } });
      if (existing) throw new BadRequestException({ code: 'ALREADY_SIGNED_UP', message: '您已报名该活动。' });
      const count = await tx.activitySignup.count({ where: { activityId } });
      if (count >= activity.quota) throw new BadRequestException({ code: 'ACTIVITY_FULL', message: '该活动名额已满。' });
      const signup = await tx.activitySignup.create({ data: { activityId, residentId, note: note ? sanitizePlainText(note).slice(0, 300) : null, date: dateLabel() } });
      if (activity.costPoints > 0) {
        await this.points.spend(tx, {
          residentId, amount: activity.costPoints, title: `活动报名：${activity.title}`,
          referenceType: 'ACTIVITY_SIGNUP', referenceId: signup.id, referenceKey: `activity-cost:${signup.id}`,
        });
      }
      if (activity.points > 0) {
        await this.points.award(tx, {
          residentId, amount: activity.points, title: `活动参与：${activity.title}`,
          referenceType: 'ACTIVITY_SIGNUP', referenceId: signup.id, referenceKey: `activity-points:${signup.id}`,
        });
      }
      return {
        message: [activity.costPoints > 0 ? `报名扣减 ${activity.costPoints} 积分` : '', activity.points > 0 ? `获得 ${activity.points} 积分` : '']
          .filter(Boolean).join('，') || '报名成功，期待您的参与。',
        signupId: signup.id,
      };
    }, Prisma.TransactionIsolationLevel.ReadCommitted);
  }

  submitProgram(residentId: string, residentName: string, input: { activityId: string; programType: string; programName: string; note: string }, ctx: Ctx) {
    return this.idempotency.execute(`program:${residentId}`, ctx.idempotencyKey, input, async tx => {
      const activity = await tx.activity.findUnique({ where: { id: input.activityId } });
      if (!activity) throw new NotFoundException({ code: 'ACTIVITY_NOT_FOUND', message: '未找到该活动。' });
      if (activity.status !== ActivityStatus.PROGRAM_CALL) throw new BadRequestException('当前活动不在节目征集阶段。');
      if (!input.programName.trim()) throw new BadRequestException('请填写节目名称。');
      const existing = await tx.programSubmission.findUnique({ where: { activityId_residentId: { activityId: input.activityId, residentId } } });
      if (existing) throw new BadRequestException('您已提交过该活动的节目。');
      await tx.programSubmission.create({
        data: {
          activityId: input.activityId, residentId, applicant: residentName,
          programType: sanitizePlainText(input.programType).slice(0, 30),
          programName: sanitizePlainText(input.programName).slice(0, 100),
          note: sanitizePlainText(input.note).slice(0, 500), date: dateLabel(),
        },
      });
      return { message: '节目已提交，社区将联系确认彩排安排。' };
    });
  }

  submitFeedback(residentId: string, residentName: string, input: { category: string; title: string; content: string; contact?: string; anonymous: boolean }, ctx: Ctx) {
    return this.idempotency.execute(`feedback:${residentId}`, ctx.idempotencyKey, input, async tx => {
      const title = sanitizePlainText(input.title);
      const content = sanitizePlainText(input.content);
      if (!title) throw new BadRequestException('请填写意见标题。');
      if (title.length > 40) throw new BadRequestException('标题不超过 40 字。');
      if (!content) throw new BadRequestException('请填写意见内容。');
      if (content.length > 500) throw new BadRequestException('意见内容不超过 500 字。');
      const feedback = await tx.feedback.create({
        data: {
          category: input.category, title, content, authorName: residentName,
          contact: input.contact ? sanitizePlainText(input.contact).slice(0, 100) : null,
          anonymous: input.anonymous, status: FeedbackStatus.PENDING, date: dateLabel(), residentId,
        },
      });
      return { message: '意见已投入意见箱，感谢您的反馈。', feedbackId: feedback.id };
    });
  }

  private async rewardInteractionTier(tx: Prisma.TransactionClient, residentId: string, kind: 'likes' | 'comments', total: number, rewardedTiers: number) {
    const rules = await this.settings.getInteractionRules(tx);
    const threshold = kind === 'likes' ? rules.likeThreshold : rules.commentThreshold;
    const pointsPerTier = kind === 'likes' ? rules.likePoints : rules.commentPoints;
    if (threshold <= 0 || pointsPerTier <= 0) return { points: 0, tier: 0 };
    const reachedTier = Math.floor(total / threshold);
    if (reachedTier <= rewardedTiers) return { points: 0, tier: 0 };
    if ((await this.settings.getSystemSettings(tx)).pointsEnabled === '关闭') {
      return { points: 0, tier: reachedTier };
    }
    const newTiers = reachedTier - rewardedTiers;
    const points = newTiers * pointsPerTier;
    await this.points.award(tx, {
      residentId, amount: points, title: kind === 'likes' ? '邻里互动点赞奖励' : '邻里互动评论奖励',
      referenceType: 'INTERACTION', referenceId: residentId,
      referenceKey: `interaction-${kind}:${residentId}:${reachedTier}`,
    });
    return { points, tier: reachedTier };
  }
}