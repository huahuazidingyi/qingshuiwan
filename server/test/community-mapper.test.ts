import { describe, expect, it } from 'vitest';
import {
  activityStatusLabel,
  activityTypeLabel,
  feedbackStatusLabel,
  mapActivity,
  mapFeedback,
  mapNeed,
  mapOrder,
  mapServiceRecord,
  moderationLabel,
  needStatusLabel,
} from '../src/community/community-mapper.js';

describe('community mapper labels', () => {
  it('maps moderation statuses', () => {
    expect(moderationLabel).toMatchObject({
      PENDING: '待审核',
      PUBLISHED: '已发布',
      REJECTED: '已驳回',
      OFFLINE: '已下架',
    });
  });

  it('maps need statuses', () => {
    expect(needStatusLabel).toMatchObject({
      PENDING_REVIEW: '待审核',
      PENDING_RESPONSE: '待响应',
      PROCESSING: '处理中',
      COMPLETED: '已完成',
      REJECTED: '已驳回',
      OFFLINE: '已下架',
    });
  });

  it('maps feedback statuses', () => {
    expect(feedbackStatusLabel).toEqual({
      PENDING: '待处理',
      PROCESSING: '处理中',
      REPLIED: '已回复',
      ARCHIVED: '已归档',
    });
  });

  it('maps activity statuses and types', () => {
    expect(activityStatusLabel).toEqual({ SIGNUP: '报名中', PROGRAM_CALL: '节目征集中', ENDED: '已结束' });
    expect(activityTypeLabel).toEqual({ VOLUNTEER: '志愿活动', CULTURAL: '文化活动' });
  });
});

describe('community mappers', () => {
  it('redacts anonymous feedback identity for anyone other than the submitter', () => {
    const row = { id: 'f1', residentId: 'r1', authorName: '测试居民', contact: 'private', anonymous: true, status: 'PENDING' };
    for (const viewer of [undefined, 'r2']) {
      expect(mapFeedback(row, viewer)).toMatchObject({ author: '匿名居民', residentId: undefined, contact: undefined });
    }
    expect(mapFeedback(row, 'r1')).toMatchObject({ author: '测试居民', residentId: 'r1', contact: 'private' });
  });

  it('maps an activity response to UI labels', () => {
    const result = mapActivity({
      id: 'act-1', title: '活动', type: 'VOLUNTEER', description: '说明', date: '2026-10-01',
      location: '广场', quota: 10, points: 5, costPoints: 0, status: 'SIGNUP', _count: { signups: 3 },
    });
    expect(result).toMatchObject({ type: '志愿活动', status: '报名中', enrolled: 3 });
  });

  it('maps order status to the UI enum', () => {
    expect(mapOrder({ id: 'o1', rewardId: 'r1', date: '2026-10-01', code: 'C', status: 'UNUSED' }).status).toBe('unused');
    expect(mapOrder({ id: 'o2', rewardId: 'r1', date: '2026-10-01', code: 'C', status: 'USED' }).status).toBe('used');
  });

  it('maps service record status and keeps the record id', () => {
    const registered = mapServiceRecord({
      id: 'enrollment-1', serviceId: 'service-1', status: 'REGISTERED', date: '2026-10-01',
      pointsAwarded: 0, service: { title: '净滩' }, resident: { nickname: '居民' },
    });
    expect(registered).toMatchObject({
      id: 'enrollment-1', serviceId: 'service-1', status: 'registered', serviceTitle: '净滩',
    });
    expect(mapServiceRecord({ id: 'e2', serviceId: 's2', status: 'COMPLETED' }).status).toBe('completed');
    expect(mapServiceRecord({ id: 'e3', serviceId: 's2', status: 'CANCELLED' }).status).toBe('cancelled');
  });

  it('maps need fields including requester and responder', () => {
    const result = mapNeed({
      id: 'n1', category: '助餐', title: '送餐', description: '说明', expectTime: '明天',
      points: 20, requesterName: '张阿姨', responderName: '李师傅', status: 'PROCESSING',
      date: '2026-10-01', requesterId: 'r1', responderId: 'r2',
    });
    expect(result).toMatchObject({
      status: '处理中', requester: '张阿姨', responder: '李师傅', requesterId: 'r1', responderId: 'r2',
    });
  });
});