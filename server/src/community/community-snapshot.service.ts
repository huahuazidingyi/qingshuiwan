import { Injectable } from '@nestjs/common';
import { ModerationStatus, NeedStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma.service.js';
import { SettingsService } from '../common/settings.service.js';
import { dateLabel, shanghaiDayKey } from '../common/date.js';
import {
  mapActivity, mapBanner, mapFeedback, mapNeed, mapNotice, mapOrder, mapPost, mapProgram, mapReward,
  mapService, mapServiceRecord, mapTopic, mapTransaction,
} from './community-mapper.js';

@Injectable()
export class CommunitySnapshotService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
  ) {}

  async forResident(residentId: string) {
    const resident = await this.prisma.resident.findUniqueOrThrow({
      where: { id: residentId },
      include: { account: true, progress: true },
    });
    const account = resident.account ?? await this.prisma.pointAccount.upsert({
      where: { residentId },
      create: { residentId },
      update: {},
    });
    const progress = resident.progress ?? await this.prisma.interactionProgress.upsert({
      where: { residentId }, create: { residentId }, update: {},
    });
    const [rules, system] = await Promise.all([this.settings.getInteractionRules(), this.settings.getSystemSettings()]);
    const [
      services, rewards, topics, orders, ledger, votes, feedbacks, posts, needs, signups, programs, banners,
      notices, allActivities, enrollments, dailyCheckIn, signupRecords,
    ] = await Promise.all([
      this.prisma.service.findMany({ where: { active: true }, include: { _count: { select: { enrollments: { where: { status: { not: 'CANCELLED' } } } } } }, orderBy: { createdAt: 'asc' } }),
      this.prisma.reward.findMany({ where: { active: true }, orderBy: { createdAt: 'asc' } }),
      this.prisma.topic.findMany({ where: { active: true }, include: { options: true, _count: { select: { votes: true } } }, orderBy: { createdAt: 'asc' } }),
      this.prisma.rewardOrder.findMany({ where: { residentId }, include: { reward: true }, orderBy: { redeemedAt: 'desc' } }),
      this.prisma.pointLedgerEntry.findMany({ where: { accountId: residentId }, orderBy: { createdAt: 'desc' }, take: 200, include: { account: { include: { resident: true } } } }),
      this.prisma.topicVote.findMany({ where: { residentId } }),
      this.prisma.feedback.findMany({ where: { residentId }, orderBy: { createdAt: 'desc' } }),
      this.prisma.post.findMany({ where: { OR: [{ status: ModerationStatus.PUBLISHED }, { authorId: residentId }] }, include: { comments: { where: { OR: [{ status: ModerationStatus.PUBLISHED }, { authorId: residentId }] }, orderBy: { createdAt: 'asc' } } }, orderBy: { createdAt: 'desc' } }),
      this.prisma.serviceNeed.findMany({ where: { OR: [{ status: { in: [NeedStatus.PENDING_RESPONSE, NeedStatus.PROCESSING, NeedStatus.COMPLETED] } }, { requesterId: residentId }, { responderId: residentId }] }, orderBy: { createdAt: 'desc' } }),
      this.prisma.activitySignup.findMany({ where: { residentId }, include: { activity: true } }),
      this.prisma.programSubmission.findMany({ orderBy: { createdAt: 'desc' } }),
      this.prisma.bannerArticle.findMany({ where: { published: true }, orderBy: [{ sortOrder: 'asc' }, { publishDate: 'desc' }] }),
      this.prisma.notice.findMany({ where: { status: '已发布' }, orderBy: { publishedAt: 'desc' } }),
      this.prisma.activity.findMany({ include: { _count: { select: { signups: true } } }, orderBy: { createdAt: 'desc' } }),
      this.prisma.serviceEnrollment.findMany({ where: { residentId }, include: { service: true }, orderBy: { createdAt: 'desc' } }),
      this.prisma.dailyCheckIn.findUnique({
        where: { residentId_checkinDate: { residentId, checkinDate: shanghaiDayKey() } },
      }),
      this.prisma.activitySignup.findMany({ where: { residentId }, include: { resident: true }, orderBy: { createdAt: 'desc' } }),
    ]);

    return {
      apiBacked: true,
      resident: { id: resident.id, nickname: resident.nickname, avatarUrl: resident.avatarUrl, phone: resident.phone },
      pointsEnabled: system.pointsEnabled !== '关闭',
      balance: account.balance,
      totalEarned: account.totalEarned,
      totalSpent: account.totalSpent,
      interactionRules: rules,
      interactionProgress: {
        likes: progress.likes,
        comments: progress.comments,
        rewardedLikeTiers: progress.rewardedLikeTiers,
        rewardedCommentTiers: progress.rewardedCommentTiers,
      },
      serviceRecords: enrollments.map(mapServiceRecord),
      catalogServices: services.map(mapService),
      catalogRewards: rewards.map(mapReward),
      catalogTopics: topics.map(mapTopic),
      catalogActivities: allActivities.map(mapActivity),
      customServices: services.map(mapService),
      customRewards: rewards.map(mapReward),
      customTopics: topics.map(mapTopic),
      customActivities: allActivities.map(mapActivity),
      orders: orders.map(mapOrder),
      votes: votes.map(vote => ({ topicId: vote.topicId, optionIds: Array.isArray(vote.optionIds) ? vote.optionIds : [], date: vote.date })),
      feedbacks: feedbacks.map(feedback => mapFeedback(feedback, residentId)),
      transactions: ledger.map(mapTransaction),
      posts: posts.map(mapPost),
      needs: needs.map(mapNeed),
      activitySignups: signups.map(signup => signup.activityId),
      activitySignupRecords: signupRecords.map(signup => ({ id: signup.id, activityId: signup.activityId, residentId: signup.residentId, residentName: signup.resident.nickname, residentPhone: signup.resident.phone ?? '', note: signup.note ?? '', date: signup.date })),
      activitySignupNotes: Object.fromEntries(signups.filter(signup => signup.note).map(signup => [signup.activityId, signup.note as string])),
      activityArticles: Object.fromEntries(allActivities.filter(activity => activity.article).map(activity => [activity.id, activity.article as string])),
      cashRequests: [],
      programs: programs.map(mapProgram),
      bannerArticles: banners.map(mapBanner),
      notices: notices.map(mapNotice),
      hiddenHomeEntries: await this.settings.getHiddenHomeEntries(),
      today: shanghaiDayKey(),
      checkedInToday: Boolean(dailyCheckIn),
      serverDate: dateLabel(),
    };
  }

  async forAdmin(permissions: readonly string[]) {
    const has = (permission: string) => permissions.includes('*') || permissions.includes(permission);
    const canReadPoints = has('points:adjust');
    const canReadResidents = has('resident:manage');
    const rules = await (has('system:manage') ? this.settings.getInteractionRules() : undefined);
    const [
      residents, services, rewards, topics, orders, ledger, feedbacks, posts, needs, signups, programs,
      banners, notices, activities, enrollments, settings,
    ] = await Promise.all([
      (canReadResidents || canReadPoints) ? this.prisma.resident.findMany({ include: { account: true }, orderBy: { createdAt: 'desc' } }) : [],
      (has('service:manage')) ? this.prisma.service.findMany({ include: { _count: { select: { enrollments: { where: { status: { not: 'CANCELLED' } } } } } }, orderBy: { createdAt: 'asc' } }) : [],
      (has('order:manage')) ? this.prisma.reward.findMany({ orderBy: { createdAt: 'asc' } }) : [],
      (has('content:review')) ? this.prisma.topic.findMany({ include: { options: true, _count: { select: { votes: true } } }, orderBy: { createdAt: 'asc' } }) : [],
      (has('order:manage')) ? this.prisma.rewardOrder.findMany({ include: { reward: true, resident: true }, orderBy: { redeemedAt: 'desc' } }) : [],
      (canReadPoints) ? this.prisma.pointLedgerEntry.findMany({ include: { account: { include: { resident: true } } }, orderBy: { createdAt: 'desc' }, take: 500 }) : [],
      (has('feedback:manage')) ? this.prisma.feedback.findMany({ include: { resident: true }, orderBy: { createdAt: 'desc' } }) : [],
      (has('content:review')) ? this.prisma.post.findMany({ include: { comments: { orderBy: { createdAt: 'asc' } } }, orderBy: { createdAt: 'desc' } }) : [],
      (has('need:review')) ? this.prisma.serviceNeed.findMany({ orderBy: { createdAt: 'desc' } }) : [],
      (has('activity:manage')) ? this.prisma.activitySignup.findMany({ include: { activity: true, resident: true }, orderBy: { createdAt: 'desc' } }) : [],
      (has('activity:manage')) ? this.prisma.programSubmission.findMany({ orderBy: { createdAt: 'desc' } }) : [],
      (has('banner:manage')) ? this.prisma.bannerArticle.findMany({ orderBy: [{ sortOrder: 'asc' }, { publishDate: 'desc' }] }) : [],
      (has('banner:manage')) ? this.prisma.notice.findMany({ orderBy: { createdAt: 'desc' } }) : [],
      (has('activity:manage')) ? this.prisma.activity.findMany({ include: { _count: { select: { signups: true } } }, orderBy: { createdAt: 'desc' } }) : [],
      (has('service:manage')) ? this.prisma.serviceEnrollment.findMany({ include: { service: true, resident: true }, orderBy: { createdAt: 'desc' } }) : [],
      has('system:manage') ? this.settings.getSystemSettings() : undefined,
    ]);

    return {
      apiBacked: true,
      balance: canReadPoints ? residents.reduce((sum, row) => sum + (row.account?.balance ?? 0), 0) : 0,
      totalEarned: canReadPoints ? residents.reduce((sum, row) => sum + (row.account?.totalEarned ?? 0), 0) : 0,
      totalSpent: canReadPoints ? residents.reduce((sum, row) => sum + (row.account?.totalSpent ?? 0), 0) : 0,
      interactionRules: rules,
      interactionProgress: { likes: 0, comments: 0, rewardedLikeTiers: 0, rewardedCommentTiers: 0 },
      serviceRecords: enrollments.map(mapServiceRecord),
      catalogServices: services.map(mapService),
      catalogRewards: rewards.map(mapReward),
      catalogTopics: topics.map(mapTopic),
      catalogActivities: activities.map(mapActivity),
      customServices: services.map(mapService),
      customRewards: rewards.map(mapReward),
      customTopics: topics.map(mapTopic),
      customActivities: activities.map(mapActivity),
      orders: orders.map(mapOrder),
      votes: [],
      feedbacks: feedbacks.map(feedback => mapFeedback(feedback)),
      transactions: ledger.map(mapTransaction),
      posts: posts.map(mapPost),
      needs: needs.map(mapNeed),
      activitySignups: signups.map(signup => signup.activityId),
      activitySignupRecords: signups.map(signup => ({ id: signup.id, activityId: signup.activityId, residentId: signup.residentId, residentName: signup.resident.nickname, residentPhone: signup.resident.phone ?? '', note: signup.note ?? '', date: signup.date })),
      activitySignupNotes: Object.fromEntries(signups.filter(signup => signup.note).map(signup => [`${signup.activityId}:${signup.residentId}`, signup.note as string])),
      activityArticles: Object.fromEntries(activities.filter(activity => activity.article).map(activity => [activity.id, activity.article as string])),
      cashRequests: [],
      programs: programs.map(mapProgram),
      bannerArticles: banners.map(mapBanner),
      notices: notices.map(mapNotice),
      residents: residents.map(resident => ({
        id: resident.id,
        name: resident.nickname,
        nickname: resident.nickname,
        phone: canReadResidents ? resident.phone ?? '' : '',
        status: resident.status,
        role: '认证居民',
        points: canReadPoints ? resident.account?.balance ?? 0 : 0,
        totalEarned: canReadPoints ? resident.account?.totalEarned ?? 0 : 0,
        joinedAt: dateLabel(resident.createdAt),
      })),
      settings,
      serverDate: dateLabel(),
    };
  }

  async publicCatalogs() {
    const [services, rewards, topics, activities, banners, notices] = await Promise.all([
      this.prisma.service.findMany({ where: { active: true }, orderBy: { createdAt: 'asc' } }),
      this.prisma.reward.findMany({ where: { active: true }, orderBy: { createdAt: 'asc' } }),
      this.prisma.topic.findMany({ where: { active: true }, include: { options: true, _count: { select: { votes: true } } }, orderBy: { createdAt: 'asc' } }),
      this.prisma.activity.findMany({ include: { _count: { select: { signups: true } } }, orderBy: { createdAt: 'desc' } }),
      this.prisma.bannerArticle.findMany({ where: { published: true }, orderBy: { sortOrder: 'asc' } }),
      this.prisma.notice.findMany({ where: { status: '已发布' }, orderBy: { publishedAt: 'desc' } }),
    ]);
    return {
      services: services.map(mapService), rewards: rewards.map(mapReward), topics: topics.map(mapTopic),
      activities: activities.map(mapActivity), banners: banners.map(mapBanner), notices: notices.map(mapNotice),
    };
  }
}
