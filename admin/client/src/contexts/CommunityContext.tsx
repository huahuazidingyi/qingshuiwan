import { useMemo } from "react";
import { resolveCatalogAssets } from "@/lib/assets";
import { apiRequest, getErrorMessage } from "@/lib/api";
import type { AdminSnapshot } from "@/lib/admin-types";
import {
  type CashRequest,
  type CashStatus,
  type CommunityActivity,
  type CommunityFeedback,
  type CommunityPost,
  type CommunityReward,
  type CommunityService,
  type CommunityState,
  type CommunityTopic,
  type CommunityTransaction,
  type FeedbackCategory,
  type InteractionProgress,
  type InteractionRules,
  type ModerationStatus,
  type NeedCategory,
  type NeedStatus,
  type ProgramSubmission,
  type ServiceNeed,
  type BannerArticle,
  activities as seedActivities,
  cashRequests as seedCashRequests,
  defaultBannerArticles,
  feedbacks as seedFeedbacks,
  needs as seedNeeds,
  posts as seedPosts,
  rewards,
  services as seedServices,
  topics,
} from "@/lib/community-data";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";

export type {
  BannerArticle,
  CashRequest,
  CashStatus,
  CommunityActivity,
  CommunityFeedback,
  CommunityPost,
  CommunityReward,
  CommunityService,
  CommunityState,
  CommunityTopic,
  FeedbackCategory,
  FeedbackStatus,
  InteractionProgress,
  InteractionRules,
  ModerationStatus,
  NeedCategory,
  NeedStatus,
  ServiceNeed,
} from "@/lib/community-data";

export type DemoRole = "居民" | "志愿者" | "社区工作人员";

const STORAGE_KEY = "qswpoints.community.demo.v2";
const DEMO_ACTION_DATE = "2026-10-21";
const DAILY_CHECKIN_KEY = "qswpoints.daily-checkin.v1";
export const DAILY_CHECKIN_POINTS = 5;

/** 以本地时间生成 YYYY-MM-DD，用作"每天一次"的签到标识。 */
function todayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = `${d.getMonth() + 1}`.padStart(2, "0");
  const day = `${d.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${day}`;
}

type ActionResult = { ok: boolean; message: string };
type RedeemResult = ActionResult & { orderId?: string };

export interface CommunityContextValue {
  state: CommunityState;
  /** Immutable raw service catalog; derive availability from capacity/enrolled and state records. */
  services: CommunityService[];
  /** Immutable raw reward catalog; derive availability from stock and state orders. */
  rewards: CommunityReward[];
  /** Immutable raw topic catalog; derive option totals from option.votes and state votes. */
  topics: CommunityTopic[];
  /** Immutable raw activity catalog; derive signups from state.activitySignups. */
  activities: CommunityActivity[];
  /** 首页 banner 轮播文章列表（后台创建维护，公众号式富文本）。 */
  bannerArticles: BannerArticle[];
  /** 后台新增/编辑首页 banner 文章（带 id 则更新，否则新增）。 */
  saveBannerArticle: (
    input: Omit<BannerArticle, "updatedAt" | "id"> & { id?: string }
  ) => ActionResult;
  /** 后台删除首页 banner 轮播。 */
  removeBannerArticle: (id: string) => ActionResult;
  /** 后台调整首页轮播展示顺序（传入按新顺序排列的 id 列表）。 */
  reorderBannerArticles: (orderedIds: string[]) => ActionResult;
  enroll: (id: string) => ActionResult;
  completeService: (id: string) => ActionResult;
  /** 后台新增/编辑/删除志愿服务，同步到居民端服务目录。 */
  addService: (input: Omit<CommunityService, "id" | "enrolled"> & { id?: string }) => ActionResult;
  updateService: (id: string, input: Partial<Omit<CommunityService, "id">>) => ActionResult;
  removeService: (id: string) => ActionResult;
  /** 后台新增/编辑/删除议事议题，同步到居民端议题列表。 */
  addTopic: (
    input: Omit<CommunityTopic, "id" | "options"> & {
      id?: string;
      options: Array<{ id?: string; label: string; votes?: number }>;
    }
  ) => ActionResult;
  updateTopic: (
    id: string,
    input: Partial<Omit<CommunityTopic, "id" | "options">> & {
      options?: Array<{ id?: string; label: string; votes?: number }>;
    }
  ) => ActionResult;
  removeTopic: (id: string) => ActionResult;
  /** 居民投递意见到社区意见箱。 */
  submitFeedback: (input: {
    category: FeedbackCategory;
    title: string;
    content: string;
    contact: string;
    anonymous: boolean;
  }) => ActionResult;
  /** 后台回复意见反馈并更新处理状态。 */
  replyFeedback: (id: string, reply: string, status: "处理中" | "已回复" | "已归档") => ActionResult;
  /** 后台删除意见反馈。 */
  removeFeedback: (id: string) => ActionResult;
  /** 后台新增/编辑/删除兑换权益，同步到居民端兑换页。 */
  addReward: (input: Omit<CommunityReward, "id"> & { id?: string }) => ActionResult;
  updateReward: (id: string, input: Partial<Omit<CommunityReward, "id">>) => ActionResult;
  removeReward: (id: string) => ActionResult;
  redeem: (id: string) => RedeemResult;
  castVote: (id: string, optionIds: string[]) => ActionResult;
  /** 每天登录签到领取积分（每天一次，重复领取会被拒绝）。 */
  claimDailyCheckIn: () => ActionResult;
  /** 今天是否已经完成签到。 */
  hasCheckedInToday: () => boolean;
  reset: () => void;

  // 邻里互动
  likePost: (id: string) => ActionResult;
  addComment: (postId: string, content: string) => ActionResult;
  publishPost: (content: string, image?: string) => ActionResult;
  /** 后台配置点赞/评论达到数量后的积分奖励规则。 */
  saveInteractionRules: (rules: InteractionRules) => ActionResult;
  // 乐龄服务
  publishNeed: (input: {
    category: NeedCategory;
    title: string;
    description: string;
    expectTime: string;
    points: number;
  }) => ActionResult;
  respondNeed: (id: string) => ActionResult;
  completeNeed: (id: string, image?: string, note?: string) => ActionResult;
  // 社区活动
  signupActivity: (id: string, note?: string) => ActionResult;
  publishActivity: (input: {
    title: string;
    type: "志愿活动" | "文化活动";
    description: string;
    date: string;
    location: string;
    quota: number;
    points: number;
    /** 报名需扣减的积分，0 表示免费报名。 */
    costPoints?: number;
    image?: string;
  }) => ActionResult;
  /** 后台编辑过往活动的回顾富文本正文。 */
  saveActivityArticle: (id: string, content: string) => ActionResult;
  submitProgram: (input: {
    activityId: string;
    programType: string;
    programName: string;
    note: string;
  }) => ActionResult;
  // 积分激励：现金兑换申请
  requestCash: (points: number) => ActionResult;
  // 审核后台（工作人员）
  review: (
    target: "post" | "comment" | "need" | "cash",
    id: string,
    next: ModerationStatus | CashStatus | NeedStatus,
    commentPostId?: string,
    /** 审核服务需求时由后台核定的积分（仅 need 分支使用）。 */
    points?: number
  ) => ActionResult;
}

const defaultInteractionRules: InteractionRules = {
  // 每累计点赞 5 次奖励 5 分，每累计评论 3 次奖励 5 分。
  likeThreshold: 5,
  likePoints: 5,
  commentThreshold: 3,
  commentPoints: 5,
};

const initialStateTemplate: CommunityState = {
  // 580 earned - 220 spent = 360 balance. All ledger data is fictional.
  balance: 360,
  totalEarned: 580,
  totalSpent: 220,
  interactionRules: { ...defaultInteractionRules },
  interactionProgress: {
    likes: 0,
    comments: 0,
    rewardedLikeTiers: 0,
    rewardedCommentTiers: 0,
  },
  serviceRecords: [
    {
      serviceId: "elder",
      status: "completed",
      date: "2026-10-18",
    },
  ],
  customServices: [],
  customTopics: [],
  customRewards: [],
  orders: [
    {
      id: "demo-order-coffee-001",
      rewardId: "coffee",
      date: "2026-10-19",
      code: "DEMO1001",
      status: "unused",
    },
    {
      id: "demo-order-haircut-001",
      rewardId: "haircut",
      date: "2026-10-20",
      code: "DEMO1002",
      status: "used",
    },
    {
      id: "demo-order-vegetable-001",
      rewardId: "vegetable",
      date: "2026-10-20",
      code: "DEMO1003",
      status: "unused",
    },
  ],
  votes: [],
  feedbacks: seedFeedbacks.map(item => ({ ...item })),
  posts: seedPosts.map(post => ({
    ...post,
    comments: post.comments.map(comment => ({ ...comment })),
  })),
  needs: seedNeeds.map(need => ({ ...need })),
  activitySignups: [],
  activitySignupNotes: {},
  activityArticles: {},
  cashRequests: seedCashRequests.map(request => ({ ...request })),
  customActivities: [],
  bannerArticles: defaultBannerArticles.map(article => ({ ...article })),
  programs: [
    {
      id: "program-demo-1",
      activityId: "act-festival",
      applicant: "张阿姨",
      programType: "舞蹈",
      programName: "扇子舞《茉莉花》",
      note: "6 人队伍，每晚 19:00 后可在广场排练，需要一张 4 × 4 米地垫。",
      date: "2026-10-22",
    },
  ],
  transactions: [
    {
      id: "demo-transaction-elder",
      title: "历史积分：长者智能助餐协助",
      date: "2026-10-18",
      amount: 120,
      type: "earn",
    },
    {
      id: "demo-transaction-deliberation",
      title: "历史积分：文明宣传志愿服务",
      date: "2026-10-19",
      amount: 160,
      type: "earn",
    },
    {
      id: "demo-transaction-garden",
      title: "历史积分：社区花园共建",
      date: "2026-10-20",
      amount: 300,
      type: "earn",
    },
    {
      id: "demo-transaction-coffee",
      title: "兑换：邻里咖啡体验券",
      date: "2026-10-19",
      amount: -60,
      type: "spend",
    },
    {
      id: "demo-transaction-haircut",
      title: "兑换：便民理发服务券",
      date: "2026-10-20",
      amount: -80,
      type: "spend",
    },
    {
      id: "demo-transaction-vegetable",
      title: "兑换：新鲜蔬菜抵扣券",
      date: "2026-10-20",
      amount: -80,
      type: "spend",
    },
  ],
};

/** Returns a fresh copy so reset and separate Provider instances never share mutable arrays. */
export function createInitialCommunityState(): CommunityState {
  return {
    ...initialStateTemplate,
    interactionRules: { ...initialStateTemplate.interactionRules },
    interactionProgress: { ...initialStateTemplate.interactionProgress },
    serviceRecords: initialStateTemplate.serviceRecords.map(record => ({
      ...record,
    })),
    customServices: initialStateTemplate.customServices.map(service => ({
      ...service,
      requirements: [...service.requirements],
    })),
    customTopics: initialStateTemplate.customTopics.map(item => ({
      ...item,
      options: item.options.map(option => ({ ...option })),
    })),
    customRewards: initialStateTemplate.customRewards.map(item => ({
      ...item,
      rules: [...item.rules],
    })),
    orders: initialStateTemplate.orders.map(order => ({ ...order })),
    votes: initialStateTemplate.votes.map(vote => ({
      ...vote,
      optionIds: [...vote.optionIds],
    })),
    feedbacks: initialStateTemplate.feedbacks.map(item => ({ ...item })),
    transactions: initialStateTemplate.transactions.map(transaction => ({
      ...transaction,
    })),
    posts: initialStateTemplate.posts.map(post => ({
      ...post,
      comments: post.comments.map(comment => ({ ...comment })),
    })),
    needs: initialStateTemplate.needs.map(need => ({ ...need })),
    activitySignups: [...initialStateTemplate.activitySignups],
    activitySignupNotes: { ...initialStateTemplate.activitySignupNotes },
    activityArticles: { ...initialStateTemplate.activityArticles },
    cashRequests: initialStateTemplate.cashRequests.map(request => ({
      ...request,
    })),
    customActivities: initialStateTemplate.customActivities.map(activity => ({
      ...activity,
    })),
    bannerArticles: initialStateTemplate.bannerArticles.map(article => ({
      ...article,
    })),
    programs: initialStateTemplate.programs.map(program => ({ ...program })),
  };
}

const communityContext = createContext<CommunityContextValue | null>(null);

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonNegativeFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isDateString(value: unknown): value is string {
  return (
    typeof value === "string" && value.trim().length > 0 && value.length <= 80
  );
}

function hasKnownServiceId(value: unknown): value is CommunityService["id"] {
  return (
    typeof value === "string" &&
    (seedServices.some(service => service.id === value) || value.startsWith("svc-"))
  );
}

function hasKnownRewardId(
  value: unknown,
  custom: CommunityReward[] = []
): value is CommunityReward["id"] {
  return (
    typeof value === "string" &&
    (rewards.some(reward => reward.id === value) ||
      custom.some(reward => reward.id === value))
  );
}

function hasKnownTopicId(
  value: unknown,
  custom: CommunityTopic[] = []
): value is CommunityTopic["id"] {
  return (
    typeof value === "string" &&
    (topics.some(topic => topic.id === value) ||
      custom.some(topic => topic.id === value))
  );
}

function isValidBannerArticle(value: unknown): value is BannerArticle {
  return (
    isObject(value) &&
    typeof value.id === "string" &&
    typeof value.title === "string" &&
    typeof value.cover === "string" &&
    typeof value.source === "string" &&
    typeof value.publishDate === "string" &&
    typeof value.content === "string" &&
    typeof value.updatedAt === "string"
  );
}

/** 校验并清洗 localStorage 中的轮播数组；为空或损坏时回退默认三篇。 */
function normalizeBannerArticles(value: unknown): BannerArticle[] {
  if (!Array.isArray(value)) return defaultBannerArticles.map(a => ({ ...a }));
  const valid = value.filter(isValidBannerArticle).map(article => ({ ...article }));
  return valid.length ? valid : defaultBannerArticles.map(a => ({ ...a }));
}

/**
 * Reject corrupted or stale localStorage rather than partially merging it with
 * the seed. This keeps the ledger internally consistent on reload.
 */
export function isValidCommunityState(value: unknown): value is CommunityState {
  if (!isObject(value)) return false;

  const {
    balance,
    totalEarned,
    totalSpent,
    interactionRules,
    interactionProgress,
    serviceRecords,
    customServices,
    customTopics,
    customRewards,
    orders,
    votes,
    feedbacks,
    transactions,
    posts,
    needs,
    activitySignups,
    activitySignupNotes,
    activityArticles,
    cashRequests,
    customActivities,
    programs,
  } = value;
  if (
    !isNonNegativeFiniteNumber(balance) ||
    !isNonNegativeFiniteNumber(totalEarned) ||
    !isNonNegativeFiniteNumber(totalSpent) ||
    !isObject(interactionRules) ||
    !isNonNegativeFiniteNumber(interactionRules.likeThreshold) ||
    !isNonNegativeFiniteNumber(interactionRules.likePoints) ||
    !isNonNegativeFiniteNumber(interactionRules.commentThreshold) ||
    !isNonNegativeFiniteNumber(interactionRules.commentPoints) ||
    !isObject(interactionProgress) ||
    !isNonNegativeFiniteNumber(interactionProgress.likes) ||
    !isNonNegativeFiniteNumber(interactionProgress.comments) ||
    !isNonNegativeFiniteNumber(interactionProgress.rewardedLikeTiers) ||
    !isNonNegativeFiniteNumber(interactionProgress.rewardedCommentTiers) ||
    !Array.isArray(serviceRecords) ||
    !Array.isArray(customServices) ||
    !Array.isArray(customTopics) ||
    !Array.isArray(customRewards) ||
    !Array.isArray(orders) ||
    !Array.isArray(votes) ||
    !Array.isArray(feedbacks) ||
    !Array.isArray(transactions) ||
    !Array.isArray(posts) ||
    !Array.isArray(needs) ||
    !Array.isArray(activitySignups) ||
    !isObject(activitySignupNotes) ||
    !Object.values(activitySignupNotes).every(note => typeof note === "string") ||
    !isObject(activityArticles) ||
    !Object.values(activityArticles).every(article => typeof article === "string") ||
    !Array.isArray(cashRequests) ||
    !Array.isArray(customActivities) ||
    !Array.isArray(programs)
  ) {
    return false;
  }

  if (
    !customServices.every(
      service =>
        isObject(service) &&
        typeof service.id === "string" &&
        service.id.startsWith("svc-") &&
        typeof service.title === "string" &&
        typeof service.category === "string" &&
        typeof service.description === "string" &&
        typeof service.time === "string" &&
        typeof service.location === "string" &&
        isFiniteNumber(service.points) &&
        isFiniteNumber(service.capacity) &&
        typeof service.duration === "string" &&
        Array.isArray(service.requirements) &&
        service.requirements.every(req => typeof req === "string")
    )
  ) {
    return false;
  }

  const knownRewards: CommunityReward[] = [...(customRewards as CommunityReward[]), ...rewards];
  const knownTopics: CommunityTopic[] = [...(customTopics as CommunityTopic[]), ...topics];

  if (
    !serviceRecords.every(
      record =>
        isObject(record) &&
        hasKnownServiceId(record.serviceId) &&
        (record.status === "registered" || record.status === "completed") &&
        isDateString(record.date)
    ) ||
    !orders.every(
      order =>
        isObject(order) &&
        typeof order.id === "string" &&
        order.id.length > 0 &&
        hasKnownRewardId(order.rewardId, customRewards) &&
        isDateString(order.date) &&
        typeof order.code === "string" &&
        order.code.length > 0 &&
        (order.status === "unused" || order.status === "used")
    ) ||
    !transactions.every(
      transaction =>
        isObject(transaction) &&
        typeof transaction.id === "string" &&
        transaction.id.length > 0 &&
        typeof transaction.title === "string" &&
        transaction.title.length > 0 &&
        isDateString(transaction.date) &&
        isFiniteNumber(transaction.amount) &&
        ((transaction.type === "earn" && transaction.amount >= 0) ||
          (transaction.type === "spend" && transaction.amount <= 0))
    )
  ) {
    return false;
  }

  const serviceIds = new Set(serviceRecords.map(record => record.serviceId));
  const orderIds = new Set(orders.map(order => order.id));
  const orderCodes = new Set(orders.map(order => order.code));
  const transactionIds = new Set(
    transactions.map(transaction => transaction.id)
  );
  if (
    serviceIds.size !== serviceRecords.length ||
    orderIds.size !== orders.length ||
    orderCodes.size !== orders.length ||
    transactionIds.size !== transactions.length
  ) {
    return false;
  }

  const validVotes = votes.every(vote => {
    if (
      !isObject(vote) ||
      !hasKnownTopicId(vote.topicId, customTopics) ||
      !Array.isArray(vote.optionIds) ||
      !vote.optionIds.every(optionId => typeof optionId === "string") ||
      !isDateString(vote.date)
    ) {
      return false;
    }

    const topic = knownTopics.find(item => item.id === vote.topicId);
    if (
      !topic ||
      vote.optionIds.length === 0 ||
      new Set(vote.optionIds).size !== vote.optionIds.length
    ) {
      return false;
    }
    if (
      (!topic.multiple && vote.optionIds.length !== 1) ||
      (topic.multiple && vote.optionIds.length > 2)
    ) {
      return false;
    }
    return vote.optionIds.every(optionId =>
      topic.options.some(option => option.id === optionId)
    );
  });

  if (
    !validVotes ||
    new Set(votes.map(vote => vote.topicId)).size !== votes.length
  )
    return false;

  const validFeedbacks = (feedbacks as unknown[]).every(item =>
    isObject(item) &&
    typeof item.id === "string" &&
    typeof item.title === "string" &&
    typeof item.content === "string" &&
    typeof item.author === "string" &&
    typeof item.anonymous === "boolean" &&
    ["待处理", "处理中", "已回复", "已归档"].includes(item.status as string) &&
    isDateString(item.date)
  );
  if (
    !validFeedbacks ||
    new Set((feedbacks as { id: string }[]).map(item => item.id)).size !==
      feedbacks.length
  )
    return false;

  const earned = transactions
    .filter(transaction => transaction.type === "earn")
    .reduce((sum, transaction) => sum + transaction.amount, 0);
  const spent = transactions
    .filter(transaction => transaction.type === "spend")
    .reduce((sum, transaction) => sum - transaction.amount, 0);

  return (
    earned === totalEarned &&
    spent === totalSpent &&
    totalEarned - totalSpent === balance
  );
}

function readStoredState(): CommunityState {
  if (typeof window === "undefined") return createInitialCommunityState();

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialCommunityState();
    const parsed: unknown = JSON.parse(raw);
    // 旧版本 state 缺少 feedbacks：先补齐再校验，避免整体重置丢失演示数据。
    const withFeedbacks =
      isObject(parsed) && !Array.isArray((parsed as { feedbacks?: unknown }).feedbacks)
        ? { ...parsed, feedbacks: seedFeedbacks.map(item => ({ ...item })) }
        : parsed;
    // 旧版本 state 缺少 activitySignupNotes：补齐为空对象再校验。
    const withSignupNotes =
      isObject(withFeedbacks) &&
      !isObject((withFeedbacks as { activitySignupNotes?: unknown }).activitySignupNotes)
        ? { ...withFeedbacks, activitySignupNotes: {} }
        : withFeedbacks;
    // 旧版本 state 缺少 activityArticles：补齐为空对象再校验。
    const withActivityArticles =
      isObject(withSignupNotes) &&
      !isObject((withSignupNotes as { activityArticles?: unknown }).activityArticles)
        ? { ...withSignupNotes, activityArticles: {} }
        : withSignupNotes;
    // 旧版本 state 缺少互动积分规则与进度：补齐默认值再校验。
    const withInteractionRules =
      isObject(withActivityArticles) &&
      !isObject((withActivityArticles as { interactionRules?: unknown }).interactionRules)
        ? { ...withActivityArticles, interactionRules: { ...defaultInteractionRules } }
        : withActivityArticles;
    const withInteractionProgress =
      isObject(withInteractionRules) &&
      !isObject((withInteractionRules as { interactionProgress?: unknown }).interactionProgress)
        ? {
            ...withInteractionRules,
            interactionProgress: {
              likes: 0,
              comments: 0,
              rewardedLikeTiers: 0,
              rewardedCommentTiers: 0,
            },
          }
        : withInteractionRules;
    return isValidCommunityState(withInteractionProgress)
      ? {
          ...withInteractionProgress,
          customTopics: Array.isArray((withSignupNotes as { customTopics?: unknown }).customTopics)
            ? (withSignupNotes as { customTopics: CommunityTopic[] }).customTopics
            : [],
          customRewards: Array.isArray((withSignupNotes as { customRewards?: unknown }).customRewards)
            ? (withSignupNotes as { customRewards: CommunityReward[] }).customRewards
            : [],
          feedbacks: Array.isArray((withSignupNotes as { feedbacks?: unknown }).feedbacks)
            ? (withSignupNotes as { feedbacks: CommunityFeedback[] }).feedbacks
            : seedFeedbacks.map(item => ({ ...item })),
          bannerArticles: normalizeBannerArticles(
            (withSignupNotes as { bannerArticles?: unknown }).bannerArticles
          ),
        }
      : createInitialCommunityState();
  } catch {
    // Storage can be unavailable in privacy mode or malformed by manual edits.
    return createInitialCommunityState();
  }
}

function persistState(state: CommunityState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // The ref and React state still provide a complete in-memory demo session.
  }
}

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** 发放积分时同步更新余额、累计获得与流水，保证账本一致。 */
function applyEarn(
  state: CommunityState,
  amount: number,
  title: string
): Pick<CommunityState, "balance" | "totalEarned" | "transactions"> {
  if (!Number.isFinite(amount) || amount <= 0) {
    return {
      balance: state.balance,
      totalEarned: state.totalEarned,
      transactions: state.transactions,
    };
  }
  return {
    balance: state.balance + amount,
    totalEarned: state.totalEarned + amount,
    transactions: [
      ...state.transactions,
      {
        id: createId("interaction-earn"),
        title,
        date: DEMO_ACTION_DATE,
        amount,
        type: "earn",
      },
    ],
  };
}

function countClaimedStock(
  state: CommunityState,
  rewardId: CommunityReward["id"]
): number {
  return state.orders.filter(order => order.rewardId === rewardId).length;
}

/** 种子服务 + 后台新增服务，居民端与报名逻辑统一使用。 */
function allServices(state: CommunityState): CommunityService[] {
  return [...state.customServices, ...seedServices];
}

/** 种子议题 + 后台新增议题。 */
function allTopics(state: CommunityState): CommunityTopic[] {
  return [...state.customTopics, ...topics];
}

/** 种子权益 + 后台新增权益。 */
function allRewards(state: CommunityState): CommunityReward[] {
  return [...state.customRewards, ...rewards];
}

function countServicePlaces(
  state: CommunityState,
  serviceId: CommunityService["id"]
): number {
  return state.serviceRecords.filter(record => record.serviceId === serviceId)
    .length;
}

function nextDemoCode(state: CommunityState): string {
  const latest = state.orders.reduce((max, order) => {
    const matched = /^DEMO(\d{4})$/.exec(order.code);
    return matched ? Math.max(max, Number(matched[1])) : max;
  }, 1000);
  return `DEMO${String(latest + 1).padStart(4, "0")}`;
}

export function CommunityProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<CommunityState>(readStoredState);
  // Keep rapid consecutive local actions consistent with the latest committed value.
  const stateRef = useRef(state);

  const commit = useCallback((nextState: CommunityState) => {
    stateRef.current = nextState;
    setState(nextState);
    persistState(nextState);
  }, []);

  const enroll = useCallback(
    (id: string): ActionResult => {
      const current = stateRef.current;
      const service = allServices(current).find(item => item.id === id);
      if (!service) return { ok: false, message: "未找到该活动。" };

      if (
        current.serviceRecords.some(record => record.serviceId === service.id)
      ) {
        return { ok: false, message: "您已报名或完成过该活动。" };
      }

      const remaining =
        service.capacity -
        service.enrolled -
        countServicePlaces(current, service.id);
      if (remaining <= 0) return { ok: false, message: "该活动名额已满。" };

      commit({
        ...current,
        serviceRecords: [
          ...current.serviceRecords,
          {
            serviceId: service.id,
            status: "registered",
            date: DEMO_ACTION_DATE,
          },
        ],
      });
      return { ok: true, message: "报名成功；完成服务后可领取积分。" };
    },
    [commit]
  );

  const completeService = useCallback(
    (id: string): ActionResult => {
      const current = stateRef.current;
      const service = allServices(current).find(item => item.id === id);
      if (!service) return { ok: false, message: "未找到该活动。" };

      const record = current.serviceRecords.find(
        item => item.serviceId === service.id
      );
      if (!record) return { ok: false, message: "请先报名该活动。" };
      if (record.status === "completed")
        return { ok: false, message: "该活动已完成，积分不可重复领取。" };

      const nextTransactions: CommunityTransaction[] = [
        ...current.transactions,
        {
          id: createId(`service-${service.id}`),
          title: `服务完成：${service.title}`,
          date: DEMO_ACTION_DATE,
          amount: service.points,
          type: "earn",
        },
      ];
      commit({
        ...current,
        balance: current.balance + service.points,
        totalEarned: current.totalEarned + service.points,
        serviceRecords: current.serviceRecords.map(item =>
          item.serviceId === service.id
            ? { ...item, status: "completed", date: DEMO_ACTION_DATE }
            : item
        ),
        transactions: nextTransactions,
      });
      return { ok: true, message: `服务完成，已获得 ${service.points} 积分。` };
    },
    [commit]
  );

  // ---------- 后台：志愿服务目录维护 ----------
  const addService = useCallback(
    (input: Omit<CommunityService, "id" | "enrolled"> & { id?: string }): ActionResult => {
      if (!input.title?.trim())
        return { ok: false, message: "请填写服务名称。" };
      const current = stateRef.current;
      const id = input.id || `svc-${Date.now()}`;
      const service: CommunityService = {
        id,
        title: input.title.trim(),
        category: input.category || "社区服务",
        description: input.description || "",
        time: input.time || "",
        location: input.location || "",
        points: Number.isFinite(input.points) ? input.points : 0,
        capacity: Number.isFinite(input.capacity) ? input.capacity : 0,
        enrolled: 0,
        duration: input.duration || "",
        requirements: Array.isArray(input.requirements) ? input.requirements : [],
        image: input.image || undefined,
      };
      commit({
        ...current,
        customServices: [service, ...current.customServices],
      });
      return { ok: true, message: "服务项目已新增，居民端可见。" };
    },
    [commit]
  );

  const updateService = useCallback(
    (id: string, input: Partial<Omit<CommunityService, "id">>): ActionResult => {
      const current = stateRef.current;
      if (!current.customServices.some(service => service.id === id))
        return { ok: false, message: "该服务不是后台新增项目，无法修改。" };
      commit({
        ...current,
        customServices: current.customServices.map(service =>
          service.id === id ? { ...service, ...input, id } : service
        ),
      });
      return { ok: true, message: "服务项目已更新。" };
    },
    [commit]
  );

  const removeService = useCallback(
    (id: string): ActionResult => {
      const current = stateRef.current;
      if (!current.customServices.some(service => service.id === id))
        return { ok: false, message: "该服务不是后台新增项目，无法删除。" };
      commit({
        ...current,
        customServices: current.customServices.filter(service => service.id !== id),
      });
      return { ok: true, message: "服务项目已删除。" };
    },
    [commit]
  );

  const redeem = useCallback(
    (id: string): RedeemResult => {
      const reward = allRewards(stateRef.current).find(item => item.id === id);
      if (!reward) return { ok: false, message: "未找到该权益。" };

      const current = stateRef.current;
      const remaining = reward.stock - countClaimedStock(current, reward.id);
      if (remaining <= 0) return { ok: false, message: "该权益库存不足。" };
      if (current.balance < reward.points)
        return { ok: false, message: "积分余额不足。" };

      const orderId = createId(`order-${reward.id}`);
      const code = nextDemoCode(current);
      commit({
        ...current,
        balance: current.balance - reward.points,
        totalSpent: current.totalSpent + reward.points,
        orders: [
          ...current.orders,
          {
            id: orderId,
            rewardId: reward.id,
            date: DEMO_ACTION_DATE,
            code,
            status: "unused",
          },
        ],
        transactions: [
          ...current.transactions,
          {
            id: createId(`redemption-${reward.id}`),
            title: `兑换：${reward.title}`,
            date: DEMO_ACTION_DATE,
            amount: -reward.points,
            type: "spend",
          },
        ],
      });
      return { ok: true, message: "兑换成功，已生成兑换码。", orderId };
    },
    [commit]
  );

  const castVote = useCallback(
    (id: string, optionIds: string[]): ActionResult => {
      const topic = allTopics(stateRef.current).find(item => item.id === id);
      if (!topic) return { ok: false, message: "未找到该议题。" };
      if (!Array.isArray(optionIds) || optionIds.length === 0) {
        return { ok: false, message: "请选择至少一个选项。" };
      }
      if (new Set(optionIds).size !== optionIds.length) {
        return { ok: false, message: "请勿重复选择同一选项。" };
      }
      if (!topic.multiple && optionIds.length !== 1) {
        return { ok: false, message: "该议题为单选，请选择一个选项。" };
      }
      if (topic.multiple && optionIds.length > 2) {
        return { ok: false, message: "该议题最多可选择两个选项。" };
      }
      if (
        !optionIds.every(optionId =>
          topic.options.some(option => option.id === optionId)
        )
      ) {
        return { ok: false, message: "所选内容不属于该议题。" };
      }

      const current = stateRef.current;
      if (current.votes.some(vote => vote.topicId === topic.id)) {
        return { ok: false, message: "您已投过该议题。" };
      }

      commit({
        ...current,
        votes: [
          ...current.votes,
          {
            topicId: topic.id,
            optionIds: [...optionIds],
            date: DEMO_ACTION_DATE,
          },
        ],
      });
      return { ok: true, message: "投票成功，感谢参与社区共建。" };
    },
    [commit]
  );

  // ---------- 首页 banner 轮播富文本 ----------
  const saveBannerArticle = useCallback(
    (input: Omit<BannerArticle, "updatedAt" | "id"> & { id?: string }): ActionResult => {
      if (!input.title?.trim())
        return { ok: false, message: "请填写文章标题。" };
      const current = stateRef.current;
      const id = input.id || `banner-${Date.now()}`;
      const article: BannerArticle = {
        id,
        title: input.title.trim(),
        cover: input.cover || "",
        source: input.source?.trim() || "清水湾社区",
        publishDate: input.publishDate || DEMO_ACTION_DATE,
        content: input.content || "",
        updatedAt: DEMO_ACTION_DATE,
      };
      const exists = current.bannerArticles.some(item => item.id === id);
      commit({
        ...current,
        bannerArticles: exists
          ? current.bannerArticles.map(item => (item.id === id ? article : item))
          : [article, ...current.bannerArticles],
      });
      return {
        ok: true,
        message: exists
          ? "轮播内容已更新，居民端首页同步。"
          : "轮播已新增，居民端首页可见。",
      };
    },
    [commit]
  );

  const removeBannerArticle = useCallback(
    (id: string): ActionResult => {
      const current = stateRef.current;
      if (current.bannerArticles.length <= 1)
        return { ok: false, message: "至少保留一条首页轮播。" };
      commit({
        ...current,
        bannerArticles: current.bannerArticles.filter(item => item.id !== id),
      });
      return { ok: true, message: "轮播已删除。" };
    },
    [commit]
  );

  const reorderBannerArticles = useCallback(
    (orderedIds: string[]): ActionResult => {
      const current = stateRef.current;
      const map = new Map(current.bannerArticles.map(item => [item.id, item]));
      const next = orderedIds
        .map(id => map.get(id))
        .filter((item): item is BannerArticle => Boolean(item));
      // 补齐未出现在新顺序里的项，避免数据丢失。
      current.bannerArticles.forEach(item => {
        if (!orderedIds.includes(item.id)) next.push(item);
      });
      commit({ ...current, bannerArticles: next });
      return { ok: true, message: "轮播顺序已更新。" };
    },
    [commit]
  );

  // ---------- 后台议事议题 ----------
  const addTopic = useCallback(
    (
      input: Omit<CommunityTopic, "id" | "options"> & {
        id?: string;
        options: Array<{ id?: string; label: string; votes?: number }>;
      }
    ): ActionResult => {
      if (!input.title?.trim())
        return { ok: false, message: "请填写议题标题。" };
      if (!Array.isArray(input.options) || input.options.length < 2)
        return { ok: false, message: "请至少填写两个投票选项。" };
      const current = stateRef.current;
      const id = input.id || `topic-${Date.now()}`;
      const topic: CommunityTopic = {
        id,
        title: input.title.trim(),
        tag: input.tag?.trim() || "社区共建",
        description: input.description?.trim() || "",
        deadline: input.deadline?.trim() || "长期征集",
        participants: Number.isFinite(input.participants) ? input.participants : 0,
        multiple: Boolean(input.multiple),
        options: input.options.map((option: { id?: string; label: string; votes?: number }) => ({
          id: option.id || `opt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          label: option.label,
          votes: typeof option.votes === "number" && Number.isFinite(option.votes) ? option.votes : 0,
        })),
      };
      const exists = current.customTopics.some(item => item.id === id);
      commit({
        ...current,
        customTopics: exists
          ? current.customTopics.map(item => (item.id === id ? topic : item))
          : [topic, ...current.customTopics],
      });
      return { ok: true, message: exists ? "议题已更新，居民端同步。" : "议题已新增，居民端可见。" };
    },
    [commit]
  );

  const updateTopic = useCallback(
    (
      id: string,
      input: Partial<Omit<CommunityTopic, "id" | "options">> & {
        options?: Array<{ id?: string; label: string; votes?: number }>;
      }
    ): ActionResult => {
      const current = stateRef.current;
      if (!current.customTopics.some(item => item.id === id))
        return { ok: false, message: "只能编辑后台新增的议题。" };
      const { options: _options, ...rest } = input;
      const patch: Partial<CommunityTopic> = { ...rest, id };
      if (input.options) {
        patch.options = input.options.map((option, index) => ({
          id: option.id || `opt-${Date.now()}-${index}`,
          label: option.label,
          votes: typeof option.votes === "number" && Number.isFinite(option.votes) ? option.votes : 0,
        }));
      }
      commit({
        ...current,
        customTopics: current.customTopics.map(item =>
          item.id === id ? { ...item, ...patch, id } : item
        ),
      });
      return { ok: true, message: "议题已更新，居民端同步。" };
    },
    [commit]
  );

  const removeTopic = useCallback(
    (id: string): ActionResult => {
      const current = stateRef.current;
      commit({
        ...current,
        customTopics: current.customTopics.filter(item => item.id !== id),
        votes: current.votes.filter(vote => vote.topicId !== id),
      });
      return { ok: true, message: "议题已删除。" };
    },
    [commit]
  );

  // ---------- 意见反馈（居民投递 + 后台处理）----------
  const submitFeedback = useCallback(
    (input: {
      category: FeedbackCategory;
      title: string;
      content: string;
      contact: string;
      anonymous: boolean;
    }): ActionResult => {
      const title = input.title.trim();
      const content = input.content.trim();
      if (!title) return { ok: false, message: "请填写意见标题。" };
      if (title.length > 40) return { ok: false, message: "标题不超过 40 字。" };
      if (!content) return { ok: false, message: "请填写意见内容。" };
      if (content.length > 500) return { ok: false, message: "意见内容不超过 500 字。" };
      const current = stateRef.current;
      commit({
        ...current,
        feedbacks: [
          {
            id: createId("feedback"),
            category: input.category,
            title,
            content,
            author: input.anonymous ? "匿名居民" : "林晓",
            contact: input.anonymous ? undefined : input.contact.trim() || undefined,
            anonymous: input.anonymous,
            status: "待处理",
            date: DEMO_ACTION_DATE,
          },
          ...current.feedbacks,
        ],
      });
      return { ok: true, message: "意见已投入意见箱，感谢您的反馈。" };
    },
    [commit]
  );

  const replyFeedback = useCallback(
    (
      id: string,
      reply: string,
      status: "处理中" | "已回复" | "已归档"
    ): ActionResult => {
      const text = reply.trim();
      const current = stateRef.current;
      if (!current.feedbacks.some(item => item.id === id))
        return { ok: false, message: "未找到该意见反馈。" };
      if (status === "已回复" && !text)
        return { ok: false, message: "标记为已回复时请填写回复内容。" };
      commit({
        ...current,
        feedbacks: current.feedbacks.map(item =>
          item.id === id
            ? { ...item, status, reply: text || item.reply }
            : item
        ),
      });
      return { ok: true, message: "意见反馈已更新，居民端可见处理结果。" };
    },
    [commit]
  );

  const removeFeedback = useCallback(
    (id: string): ActionResult => {
      const current = stateRef.current;
      commit({
        ...current,
        feedbacks: current.feedbacks.filter(item => item.id !== id),
      });
      return { ok: true, message: "意见反馈已删除。" };
    },
    [commit]
  );

  // ---------- 后台兑换权益 ----------
  const addReward = useCallback(
    (input: Omit<CommunityReward, "id"> & { id?: string }): ActionResult => {
      if (!input.title?.trim())
        return { ok: false, message: "请填写权益名称。" };
      const current = stateRef.current;
      const id = input.id || `reward-${Date.now()}`;
      const reward: CommunityReward = {
        id,
        title: input.title.trim(),
        category: input.category || "公共服务",
        provider: input.provider?.trim() || "清水湾社区",
        points: Number.isFinite(input.points) ? input.points : 0,
        stock: Number.isFinite(input.stock) ? input.stock : 0,
        description: input.description?.trim() || "",
        rules: Array.isArray(input.rules) ? input.rules : [],
        image: input.image || undefined,
      };
      const exists = current.customRewards.some(item => item.id === id);
      commit({
        ...current,
        customRewards: exists
          ? current.customRewards.map(item => (item.id === id ? reward : item))
          : [reward, ...current.customRewards],
      });
      return { ok: true, message: exists ? "权益已更新，居民端同步。" : "权益已新增，居民端兑换页可见。" };
    },
    [commit]
  );

  const updateReward = useCallback(
    (id: string, input: Partial<Omit<CommunityReward, "id">>): ActionResult => {
      const current = stateRef.current;
      if (!current.customRewards.some(item => item.id === id))
        return { ok: false, message: "只能编辑后台新增的权益。" };
      commit({
        ...current,
        customRewards: current.customRewards.map(item =>
          item.id === id ? { ...item, ...input, id } : item
        ),
      });
      return { ok: true, message: "权益已更新，居民端同步。" };
    },
    [commit]
  );

  const removeReward = useCallback(
    (id: string): ActionResult => {
      const current = stateRef.current;
      commit({
        ...current,
        customRewards: current.customRewards.filter(item => item.id !== id),
      });
      return { ok: true, message: "权益已删除。" };
    },
    [commit]
  );

  const hasCheckedInToday = useCallback((): boolean => {
    try {
      return (window.localStorage.getItem(DAILY_CHECKIN_KEY) ?? "") === todayKey();
    } catch {
      return false;
    }
  }, []);

  const claimDailyCheckIn = useCallback((): ActionResult => {
    let last = "";
    try {
      last = window.localStorage.getItem(DAILY_CHECKIN_KEY) ?? "";
    } catch {
      /* localStorage 不可用则本次仍可领取 */
    }
    if (last === todayKey())
      return { ok: false, message: "今天已经签到过啦，明天再来。" };

    const current = stateRef.current;
    const nextTransactions: CommunityTransaction[] = [
      ...current.transactions,
      {
        id: createId("daily-checkin"),
        title: "每日登录签到",
        date: todayKey(),
        amount: DAILY_CHECKIN_POINTS,
        type: "earn",
      },
    ];
    commit({
      ...current,
      balance: current.balance + DAILY_CHECKIN_POINTS,
      totalEarned: current.totalEarned + DAILY_CHECKIN_POINTS,
      transactions: nextTransactions,
    });
    try {
      window.localStorage.setItem(DAILY_CHECKIN_KEY, todayKey());
    } catch {
      /* 忽略 localStorage 写入失败 */
    }
    return {
      ok: true,
      message: `签到成功，获得 ${DAILY_CHECKIN_POINTS} 积分。`,
    };
  }, [commit]);

  const reset = useCallback(() => {
    commit(createInitialCommunityState());
    try {
      window.localStorage.removeItem(DAILY_CHECKIN_KEY);
    } catch {
      /* 忽略 localStorage 清除失败 */
    }
  }, [commit]);

  const saveInteractionRules = useCallback(
    (rules: InteractionRules): ActionResult => {
      if (
        !isNonNegativeFiniteNumber(rules.likeThreshold) ||
        !isNonNegativeFiniteNumber(rules.likePoints) ||
        !isNonNegativeFiniteNumber(rules.commentThreshold) ||
        !isNonNegativeFiniteNumber(rules.commentPoints)
      ) {
        return { ok: false, message: "请填写有效的积分规则数值。" };
      }
      const current = stateRef.current;
      commit({
        ...current,
        interactionRules: {
          likeThreshold: Math.floor(rules.likeThreshold),
          likePoints: Math.floor(rules.likePoints),
          commentThreshold: Math.floor(rules.commentThreshold),
          commentPoints: Math.floor(rules.commentPoints),
        },
      });
      return { ok: true, message: "互动积分规则已保存。" };
    },
    [commit]
  );

  // ---------- 邻里互动 ----------
  const likePost = useCallback(
    (id: string): ActionResult => {
      const current = stateRef.current;
      const post = current.posts.find(item => item.id === id);
      if (!post) return { ok: false, message: "未找到该动态。" };
      if (post.status !== "已发布")
        return { ok: false, message: "该动态审核通过后才能点赞。" };

      const rules = current.interactionRules;
      const nextLikes = current.interactionProgress.likes + 1;
      const tier =
        rules.likeThreshold > 0
          ? Math.floor(nextLikes / rules.likeThreshold)
          : current.interactionProgress.rewardedLikeTiers;
      const earnedTiers = tier - current.interactionProgress.rewardedLikeTiers;
      const reward = earnedTiers > 0 ? earnedTiers * rules.likePoints : 0;
      const ledger = applyEarn(
        current,
        reward,
        `互动奖励：累计点赞 ${nextLikes} 次`
      );

      commit({
        ...current,
        ...ledger,
        posts: current.posts.map(item =>
          item.id === id ? { ...item, likes: item.likes + 1 } : item
        ),
        interactionProgress: {
          ...current.interactionProgress,
          likes: nextLikes,
          rewardedLikeTiers: tier,
        },
      });
      return {
        ok: true,
        message:
          reward > 0
            ? `已点赞，累计互动达标，获得 ${reward} 积分。`
            : "已点赞。",
      };
    },
    [commit]
  );

  const addComment = useCallback(
    (postId: string, content: string): ActionResult => {
      const text = content.trim();
      if (!text) return { ok: false, message: "请输入评论内容。" };
      if (text.length > 200) return { ok: false, message: "评论不超过 200 字。" };
      const current = stateRef.current;
      const post = current.posts.find(item => item.id === postId);
      if (!post) return { ok: false, message: "未找到该动态。" };

      const rules = current.interactionRules;
      const nextComments = current.interactionProgress.comments + 1;
      const tier =
        rules.commentThreshold > 0
          ? Math.floor(nextComments / rules.commentThreshold)
          : current.interactionProgress.rewardedCommentTiers;
      const earnedTiers =
        tier - current.interactionProgress.rewardedCommentTiers;
      const reward = earnedTiers > 0 ? earnedTiers * rules.commentPoints : 0;
      const ledger = applyEarn(
        current,
        reward,
        `互动奖励：累计评论 ${nextComments} 次`
      );

      commit({
        ...current,
        ...ledger,
        posts: current.posts.map(item =>
          item.id === postId
            ? {
                ...item,
                comments: [
                  ...item.comments,
                  {
                    id: createId("comment"),
                    author: "林晓",
                    content: text,
                    status: "已发布",
                  },
                ],
              }
            : item
        ),
        interactionProgress: {
          ...current.interactionProgress,
          comments: nextComments,
          rewardedCommentTiers: tier,
        },
      });
      return {
        ok: true,
        message:
          reward > 0
            ? `评论已发布，累计互动达标，获得 ${reward} 积分。`
            : "评论已发布。",
      };
    },
    [commit]
  );

  const publishPost = useCallback(
    (content: string, image?: string): ActionResult => {
      const text = content.trim();
      if (!text) return { ok: false, message: "请输入动态内容。" };
      if (text.length > 300) return { ok: false, message: "动态不超过 300 字。" };
      const current = stateRef.current;
      commit({
        ...current,
        posts: [
          {
            id: createId("post"),
            author: "林晓",
            content: text,
            image,
            likes: 0,
            date: DEMO_ACTION_DATE,
            status: "已发布",
            comments: [],
          },
          ...current.posts,
        ],
      });
      return { ok: true, message: "动态已发布，邻里动态中可见。" };
    },
    [commit]
  );

  // ---------- 乐龄服务 ----------
  const publishNeed = useCallback(
    (input: {
      category: NeedCategory;
      title: string;
      description: string;
      expectTime: string;
      points: number;
    }): ActionResult => {
      const title = input.title.trim();
      if (!title) return { ok: false, message: "请填写需求标题。" };
      if (title.length > 40)
        return { ok: false, message: "标题不超过 40 字。" };
      if (!input.expectTime.trim())
        return { ok: false, message: "请填写期望时间。" };
      // 积分由后台审核时核定，居民提交时默认为 0。
      const current = stateRef.current;
      commit({
        ...current,
        needs: [
          {
            id: createId("need"),
            category: input.category,
            title,
            description: input.description.trim(),
            expectTime: input.expectTime.trim(),
            points: Number.isFinite(input.points) ? input.points : 0,
            requester: "林晓",
            status: "待审核",
            date: DEMO_ACTION_DATE,
          },
          ...current.needs,
        ],
      });
      return { ok: true, message: "需求已提交，待社区审核后发布。" };
    },
    [commit]
  );

  const respondNeed = useCallback(
    (id: string): ActionResult => {
      const current = stateRef.current;
      const need = current.needs.find(item => item.id === id);
      if (!need) return { ok: false, message: "未找到该需求。" };
      if (need.status !== "待响应")
        return { ok: false, message: "该需求已被响应或已关闭。" };
      commit({
        ...current,
        needs: current.needs.map(item =>
          item.id === id
            ? { ...item, status: "处理中", responder: "志愿者林晓" }
            : item
        ),
      });
      return { ok: true, message: "响应成功，已记录响应人。" };
    },
    [commit]
  );

  const completeNeed = useCallback(
    (id: string, image?: string, note?: string): ActionResult => {
      const current = stateRef.current;
      const need = current.needs.find(item => item.id === id);
      if (!need) return { ok: false, message: "未找到该需求。" };
      if (need.status !== "处理中")
        return { ok: false, message: "仅处理中的需求可标记完成。" };
      const completionNote = (note ?? "").trim();
      commit({
        ...current,
        needs: current.needs.map(item =>
          item.id === id
            ? {
                ...item,
                status: "已完成",
                ...(image ? { completionImage: image } : {}),
                ...(completionNote ? { completionNote } : {}),
              }
            : item
        ),
        balance: current.balance + need.points,
        totalEarned: current.totalEarned + need.points,
        transactions: [
          ...current.transactions,
          {
            id: createId("need-earn"),
            title: `服务完成：${need.title}`,
            date: DEMO_ACTION_DATE,
            amount: need.points,
            type: "earn",
          },
        ],
      });
      return { ok: true, message: `服务已完成，获得 ${need.points} 积分。` };
    },
    [commit]
  );

  // ---------- 社区活动 ----------
  const signupActivity = useCallback(
    (id: string, note?: string): ActionResult => {
      const current = stateRef.current;
      const activity = [...seedActivities, ...current.customActivities].find(
        item => item.id === id
      );
      if (!activity) return { ok: false, message: "未找到该活动。" };
      if (current.activitySignups.includes(id))
        return { ok: false, message: "您已报名该活动。" };
      const remaining =
        activity.quota -
        activity.enrolled -
        current.activitySignups.filter(sid => sid === id).length;
      if (remaining <= 0) return { ok: false, message: "该活动名额已满。" };

      const rawCost = Number(activity.costPoints ?? 0);
      const cost = Number.isFinite(rawCost) && rawCost > 0 ? Math.floor(rawCost) : 0;
      if (cost > current.balance)
        return {
          ok: false,
          message: `报名需 ${cost} 积分，当前积分不足（余额 ${current.balance}）。`,
        };

      const trimmedNote = (note ?? "").trim();
      const reward = Number.isFinite(activity.points) && activity.points > 0
        ? Math.floor(activity.points)
        : 0;

      // 先扣报名积分（spend），再发参与积分（earn），保证账本一致。
      const nextTransactions = [...current.transactions];
      let balance = current.balance;
      let totalSpent = current.totalSpent;
      let totalEarned = current.totalEarned;
      if (cost > 0) {
        nextTransactions.push({
          id: createId("activity-cost"),
          title: `报名扣减：${activity.title}`,
          date: DEMO_ACTION_DATE,
          amount: -cost,
          type: "spend",
        });
        balance -= cost;
        totalSpent += cost;
      }
      if (reward > 0) {
        nextTransactions.push({
          id: createId("activity-reward"),
          title: `参与奖励：${activity.title}`,
          date: DEMO_ACTION_DATE,
          amount: reward,
          type: "earn",
        });
        balance += reward;
        totalEarned += reward;
      }

      commit({
        ...current,
        balance,
        totalEarned,
        totalSpent,
        transactions: nextTransactions,
        activitySignups: [...current.activitySignups, id],
        activitySignupNotes: trimmedNote
          ? { ...current.activitySignupNotes, [id]: trimmedNote }
          : current.activitySignupNotes,
      });

      const parts = ["报名成功，请按时参加。"];
      if (cost > 0) parts.push(`已扣 ${cost} 积分`);
      if (reward > 0) parts.push(`获得 ${reward} 积分`);
      return { ok: true, message: parts.join("") };
    },
    [commit]
  );

  const publishActivity = useCallback(
    (input: {
      title: string;
      type: "志愿活动" | "文化活动";
      description: string;
      date: string;
      location: string;
      quota: number;
      points: number;
      costPoints?: number;
      image?: string;
    }): ActionResult => {
      const title = input.title.trim();
      if (!title) return { ok: false, message: "请填写活动名称。" };
      if (title.length > 30)
        return { ok: false, message: "活动名称不超过 30 字。" };
      if (!input.date.trim())
        return { ok: false, message: "请填写活动时间。" };
      if (!input.location.trim())
        return { ok: false, message: "请填写活动地点。" };
      if (!Number.isFinite(input.quota) || input.quota <= 0)
        return { ok: false, message: "请填写有效的活动名额。" };
      if (!Number.isFinite(input.points) || input.points < 0)
        return { ok: false, message: "请填写有效的参与积分。" };
      const rawCost = Number(input.costPoints ?? 0);
      if (!Number.isFinite(rawCost) || rawCost < 0)
        return { ok: false, message: "请填写有效的报名扣减积分。" };
      const current = stateRef.current;
      commit({
        ...current,
        customActivities: [
          {
            id: createId("activity"),
            title,
            type: input.type,
            description: input.description.trim(),
            date: input.date.trim(),
            location: input.location.trim(),
            quota: input.quota,
            enrolled: 0,
            points: input.points,
            costPoints: rawCost,
            status: "报名中",
            image: input.image || undefined,
          },
          ...current.customActivities,
        ],
      });
      return { ok: true, message: "活动已发布，居民端可见。" };
    },
    [commit]
  );

  const saveActivityArticle = useCallback(
    (id: string, content: string): ActionResult => {
      const current = stateRef.current;
      const activity = [...seedActivities, ...current.customActivities].find(
        item => item.id === id
      );
      if (!activity) return { ok: false, message: "未找到该活动。" };
      commit({
        ...current,
        activityArticles: { ...current.activityArticles, [id]: content },
      });
      return { ok: true, message: "活动回顾已保存。" };
    },
    [commit]
  );

  const submitProgram = useCallback(
    (input: {
      activityId: string;
      programType: string;
      programName: string;
      note: string;
    }): ActionResult => {
      const current = stateRef.current;
      const activity = [...seedActivities, ...current.customActivities].find(
        item => item.id === input.activityId
      );
      if (!activity) return { ok: false, message: "未找到该活动。" };
      if (!input.programName.trim())
        return { ok: false, message: "请填写节目名称。" };
      if (current.programs.some(p => p.activityId === input.activityId))
        return { ok: false, message: "您已提交过该活动的节目。" };
      commit({
        ...current,
        programs: [
          {
            id: createId("program"),
            activityId: input.activityId,
            applicant: "林晓",
            programType: input.programType,
            programName: input.programName.trim(),
            note: input.note.trim(),
            date: DEMO_ACTION_DATE,
          },
          ...current.programs,
        ],
      });
      return { ok: true, message: "节目已提交，社区将联系确认彩排安排。" };
    },
    [commit]
  );

  // ---------- 现金兑换申请 ----------
  const requestCash = useCallback(
    (points: number): ActionResult => {
      if (!Number.isFinite(points) || points <= 0)
        return { ok: false, message: "请输入有效的积分数。" };
      const current = stateRef.current;
      if (points > current.balance)
        return { ok: false, message: "可用积分不足。" };
      commit({
        ...current,
        cashRequests: [
          {
            id: createId("cash"),
            points,
            amount: Math.round((points / 10) * 100) / 100,
            date: DEMO_ACTION_DATE,
            status: "待审核",
          },
          ...current.cashRequests,
        ],
      });
      return { ok: true, message: "兑换申请已提交，待社区审核。" };
    },
    [commit]
  );

  // ---------- 审核后台 ----------
  const review = useCallback(
    (
      target: "post" | "comment" | "need" | "cash",
      id: string,
      next: ModerationStatus | CashStatus | NeedStatus,
      commentPostId?: string,
      points?: number
    ): ActionResult => {
      const current = stateRef.current;
      if (target === "post") {
        commit({
          ...current,
          posts: current.posts.map(post =>
            post.id === id ? { ...post, status: next as ModerationStatus } : post
          ),
        });
        return { ok: true, message: `动态已${next}。` };
      }
      if (target === "comment") {
        if (!commentPostId)
          return { ok: false, message: "缺少评论所属动态。" };
        commit({
          ...current,
          posts: current.posts.map(post =>
            post.id === commentPostId
              ? {
                  ...post,
                  comments: post.comments.map(comment =>
                    comment.id === id
                      ? { ...comment, status: next as ModerationStatus }
                      : comment
                  ),
                }
              : post
          ),
        });
        return { ok: true, message: `评论已${next}。` };
      }
      if (target === "need") {
        const reviewedPoints =
          typeof points === "number" && Number.isFinite(points)
            ? Math.max(0, Math.floor(points))
            : null;
        commit({
          ...current,
          needs: current.needs.map(need =>
            need.id === id
              ? {
                  ...need,
                  status: next as NeedStatus,
                  ...(reviewedPoints !== null ? { points: reviewedPoints } : {}),
                }
              : need
          ),
        });
        return {
          ok: true,
          message:
            reviewedPoints !== null
              ? `服务需求已${next}，积分核定为 ${reviewedPoints} 分。`
              : `服务需求已${next}。`,
        };
      }
      commit({
        ...current,
        cashRequests: current.cashRequests.map(request =>
          request.id === id
            ? { ...request, status: next as CashStatus }
            : request
        ),
      });
      return { ok: true, message: `兑换申请已${next}。` };
    },
    [commit]
  );

  const value: CommunityContextValue = {
    state,
    services: allServices(state),
    rewards: allRewards(state),
    topics: allTopics(state),
    activities: [...state.customActivities, ...seedActivities].map(activity =>
      state.activityArticles[activity.id]
        ? { ...activity, article: state.activityArticles[activity.id] }
        : activity
    ),
    bannerArticles: state.bannerArticles,
    saveBannerArticle,
    removeBannerArticle,
    reorderBannerArticles,
    enroll,
    completeService,
    addService,
    updateService,
    removeService,
    addTopic,
    updateTopic,
    removeTopic,
    submitFeedback,
    replyFeedback,
    removeFeedback,
    addReward,
    updateReward,
    removeReward,
    redeem,
    castVote,
    claimDailyCheckIn,
    hasCheckedInToday,
    reset,
    likePost,
    addComment,
    publishPost,
    saveInteractionRules,
    publishNeed,
    respondNeed,
    completeNeed,
    signupActivity,
    publishActivity,
    saveActivityArticle,
    submitProgram,
    requestCash,
    review,
  };

  return (
    <communityContext.Provider value={value}>
      {children}
    </communityContext.Provider>
  );
}

export function useCommunity(): CommunityContextValue {
  const context = useContext(communityContext);
  if (!context)
    throw new Error("useCommunity 必须在 CommunityProvider 内使用。");
  return context;
}

const adminCommunityContext = createContext<{ state: AdminSnapshot; refresh: () => Promise<void> } | null>(null);

export function AdminCommunityProvider({ state, refresh, children }: {
  state: AdminSnapshot; refresh: () => Promise<void>; children: ReactNode;
}) {
  const displayState = useMemo(() => resolveCatalogAssets(state), [state]);
  return <adminCommunityContext.Provider value={{ state: displayState, refresh }}>{children}</adminCommunityContext.Provider>;
}

export function useAdminCommunity() {
  const context = useContext(adminCommunityContext);
  if (!context) throw new Error("Missing admin community provider");
  const { state, refresh } = context;
  const item = (resource: string, id: string) => `/${resource}/${encodeURIComponent(id)}`;
  const action = async (path: string, method: string, body?: unknown): Promise<ActionResult> => {
    try {
      await apiRequest(`/admin${path}`, { method, body });
    } catch (error) { return { ok: false, message: getErrorMessage(error) }; }
    try { await refresh(); }
    catch { return { ok: true, message: "已保存，但列表刷新失败，请重新加载。" }; }
    return { ok: true, message: "操作成功。" };
  };
  return {
    state, services: state.catalogServices, rewards: state.catalogRewards,
    activities: state.catalogActivities, bannerArticles: state.bannerArticles,
    addService: (input: unknown) => action("/services", "POST", input),
    updateService: (id: string, input: unknown) => action(item("services", id), "PATCH", input),
    removeService: (id: string) => action(item("services", id), "DELETE"),
    addReward: (input: unknown) => action("/rewards", "POST", input),
    updateReward: (id: string, input: unknown) => action(item("rewards", id), "PATCH", input),
    removeReward: (id: string) => action(item("rewards", id), "DELETE"),
    setResidentStatus: (id: string, status: "ACTIVE" | "DISABLED") => action(`${item("residents", id)}/status`, "PATCH", { status }),
    adjustResidentPoints: (id: string, amount: number, reason: string) => action(`${item("residents", id)}/points`, "POST", { amount, reason }),
    redeemOrder: (orderId: string) => action("/orders/redeem", "POST", { orderId }),
    completeService: (id: string) => action(`${item("service-enrollments", id)}/complete`, "POST"),
    review: (target: "need" | "post" | "comment", id: string, status: string, _postId?: string, points?: number) =>
      action(`${item(`${target}s`, id)}/review`, "PATCH", { status, points }),
    publishActivity: (input: unknown) => action("/activities", "POST", input),
    updateActivity: (id: string, input: { status: string }) => action(item("activities", id), "PATCH", input),
    saveActivityArticle: (id: string, content: string) => action(`${item("activities", id)}/article`, "PUT", { content }),
    replyFeedback: (id: string, reply: string, status: string) => action(`${item("feedbacks", id)}/reply`, "POST", { reply, status }),
    removeFeedback: (id: string) => action(item("feedbacks", id), "DELETE"),
    saveBannerArticle: (input: Omit<BannerArticle, "id" | "updatedAt"> & { id?: string }) =>
      action(input.id ? item("banners", input.id) : "/banners", input.id ? "PATCH" : "POST", input),
    removeBannerArticle: (id: string) => action(item("banners", id), "DELETE"),
    reorderBannerArticles: (orderedIds: string[]) => action("/banners/reorder", "POST", { orderedIds }),
  };
}
