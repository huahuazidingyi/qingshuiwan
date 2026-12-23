import {
  ActivityStatus,
  ActivityType,
  EnrollmentStatus,
  FeedbackStatus,
  ModerationStatus,
  NeedStatus,
  RewardOrderStatus,
} from '@prisma/client';
import { dateLabel } from '../common/date.js';

type AnyRecord = Record<string, any>;

export const moderationLabel: Record<ModerationStatus, string> = {
  PENDING: '待审核', PUBLISHED: '已发布', REJECTED: '已驳回', OFFLINE: '已下架',
};
export const needStatusLabel: Record<NeedStatus, string> = {
  PENDING_REVIEW: '待审核', PENDING_RESPONSE: '待响应', PROCESSING: '处理中', COMPLETED: '已完成', REJECTED: '已驳回', OFFLINE: '已下架',
};
export const feedbackStatusLabel: Record<FeedbackStatus, string> = {
  PENDING: '待处理', PROCESSING: '处理中', REPLIED: '已回复', ARCHIVED: '已归档',
};
export const activityStatusLabel: Record<ActivityStatus, string> = {
  SIGNUP: '报名中', PROGRAM_CALL: '节目征集中', ENDED: '已结束',
};
export const activityTypeLabel: Record<ActivityType, string> = {
  VOLUNTEER: '志愿活动', CULTURAL: '文化活动',
};

export function mapService(row: AnyRecord) {
  return {
    id: row.id,
    active: row.active,
    title: row.title,
    category: row.category,
    description: row.description,
    time: row.timeText,
    location: row.location,
    points: row.points,
    capacity: row.capacity,
    enrolled: row._count?.enrollments ?? row.enrolled ?? 0,
    duration: row.duration,
    requirements: Array.isArray(row.requirements) ? row.requirements : [],
    image: row.image ?? undefined,
    createdAt: row.createdAt?.toISOString?.() ?? row.createdAt,
    updatedAt: row.updatedAt?.toISOString?.() ?? row.updatedAt,
  };
}

export function mapReward(row: AnyRecord) {
  return {
    id: row.id,
    active: row.active,
    title: row.title,
    category: row.category,
    provider: row.provider,
    points: row.points,
    stock: row.stock,
    description: row.description,
    rules: Array.isArray(row.rules) ? row.rules : [],
    image: row.image ?? undefined,
    icon: row.icon ?? undefined,
    createdAt: row.createdAt?.toISOString?.() ?? row.createdAt,
    updatedAt: row.updatedAt?.toISOString?.() ?? row.updatedAt,
  };
}

export function mapTopic(row: AnyRecord) {
  return {
    id: row.id,
    title: row.title,
    tag: row.tag,
    description: row.description,
    deadline: row.deadline,
    participants: row._count?.votes ?? row.participants ?? 0,
    multiple: row.multiple,
    options: (row.options ?? []).map((option: AnyRecord) => ({
      id: option.id,
      label: option.label,
      votes: option.votes,
    })),
    createdAt: row.createdAt?.toISOString?.() ?? row.createdAt,
    updatedAt: row.updatedAt?.toISOString?.() ?? row.updatedAt,
  };
}

export function mapActivity(row: AnyRecord) {
  return {
    id: row.id,
    title: row.title,
    type: activityTypeLabel[row.type as ActivityType],
    description: row.description,
    date: row.date,
    location: row.location,
    quota: row.quota,
    enrolled: row._count?.signups ?? row.enrolled ?? 0,
    points: row.points,
    costPoints: row.costPoints,
    status: activityStatusLabel[row.status as ActivityStatus],
    image: row.image ?? undefined,
    album: Array.isArray(row.album) ? row.album : [],
    article: row.article ?? undefined,
    createdAt: row.createdAt?.toISOString?.() ?? row.createdAt,
    updatedAt: row.updatedAt?.toISOString?.() ?? row.updatedAt,
  };
}

export function mapPost(row: AnyRecord) {
  return {
    id: row.id,
    authorId: row.authorId ?? undefined,
    author: row.authorName,
    content: row.content,
    image: row.image ?? undefined,
    likes: row.likes,
    date: row.date,
    status: moderationLabel[row.status as ModerationStatus],
    comments: (row.comments ?? []).map((comment: AnyRecord) => ({
      id: comment.id,
      authorId: comment.authorId ?? undefined,
      postId: comment.postId,
      author: comment.authorName,
      content: comment.content,
      status: moderationLabel[comment.status as ModerationStatus],
      date: dateLabel(comment.createdAt),
    })),
    createdAt: row.createdAt?.toISOString?.() ?? row.createdAt,
  };
}

export function mapNeed(row: AnyRecord) {
  return {
    id: row.id,
    category: row.category,
    title: row.title,
    description: row.description,
    expectTime: row.expectTime,
    points: row.points,
    requesterId: row.requesterId ?? undefined,
    responderId: row.responderId ?? undefined,
    requester: row.requesterName,
    responder: row.responderName ?? undefined,
    status: needStatusLabel[row.status as NeedStatus],
    date: row.date,
    completionImage: row.completionImage ?? undefined,
    completionNote: row.completionNote ?? undefined,
    createdAt: row.createdAt?.toISOString?.() ?? row.createdAt,
  };
}

export function mapBanner(row: AnyRecord) {
  return {
    id: row.id,
    title: row.title,
    cover: row.cover,
    source: row.source,
    publishDate: row.publishDate,
    content: row.content,
    sortOrder: row.sortOrder,
    published: row.published,
    updatedAt: row.updatedAt?.toISOString?.() ?? row.updatedAt,
  };
}

export function mapFeedback(row: AnyRecord, viewerId?: string) {
  const hideIdentity = row.anonymous && row.residentId !== viewerId;
  return {
    id: row.id,
    residentId: hideIdentity ? undefined : row.residentId ?? undefined,
    category: row.category,
    title: row.title,
    content: row.content,
    author: hideIdentity ? '匿名居民' : row.authorName,
    contact: hideIdentity ? undefined : row.contact ?? undefined,
    anonymous: row.anonymous,
    status: feedbackStatusLabel[row.status as FeedbackStatus],
    reply: row.reply ?? undefined,
    date: row.date,
    createdAt: row.createdAt?.toISOString?.() ?? row.createdAt,
  };
}

export function mapOrder(row: AnyRecord) {
  return {
    id: row.id,
    rewardId: row.rewardId,
    rewardTitle: row.reward?.title,
    rewardProvider: row.reward?.provider,
    residentName: row.resident?.nickname,
    date: row.date,
    code: row.code,
    status: row.status === RewardOrderStatus.USED ? 'used' : row.status === RewardOrderStatus.CANCELLED ? 'cancelled' : 'unused',
    orderNo: row.orderNo,
    pointsSpent: row.pointsSpent,
    redeemedAt: row.redeemedAt?.toISOString?.() ?? row.redeemedAt,
  };
}

export function mapTransaction(row: AnyRecord) {
  return {
    id: row.id,
    residentName: row.account?.resident?.nickname,
    title: row.title,
    date: dateLabel(row.createdAt),
    amount: row.amount,
    type: row.amount >= 0 ? 'earn' : 'spend',
    balanceAfter: row.balanceAfter,
    createdAt: row.createdAt?.toISOString?.() ?? row.createdAt,
  };
}

export function mapProgram(row: AnyRecord) {
  return {
    id: row.id,
    activityId: row.activityId,
    applicant: row.applicant,
    programType: row.programType,
    programName: row.programName,
    note: row.note,
    date: row.date,
  };
}

export function mapNotice(row: AnyRecord) {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    status: row.status,
    type: '社区通知',
    date: dateLabel(row.publishedAt ?? row.createdAt),
    publishedAt: row.publishedAt?.toISOString?.() ?? null,
    createdAt: row.createdAt?.toISOString?.() ?? row.createdAt,
  };
}

export function mapServiceRecord(row: AnyRecord) {
  return {
    id: row.id,
    serviceId: row.serviceId,
    serviceTitle: row.service?.title,
    residentName: row.resident?.nickname,
    status: row.status === EnrollmentStatus.COMPLETED ? 'completed' : row.status === EnrollmentStatus.CANCELLED ? 'cancelled' : 'registered',
    date: row.date,
    pointsAwarded: row.pointsAwarded,
  };
}



