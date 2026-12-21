import { reactive, computed } from 'vue'
import {
  activities as seedActivities,
  cashRequests as seedCashRequests,
  defaultBannerArticles,
  feedbacks as seedFeedbacks,
  needs as seedNeeds,
  posts as seedPosts,
  rewards as seedRewards,
  services as seedServices,
  topics as seedTopics,
  type CommunityState,
  type CommunityService,
  type CommunityReward,
  type CommunityTopic,
  type CommunityFeedback,
  type CommunityTransaction,
  type FeedbackCategory,
  type InteractionRules,
  type NeedCategory,
  type ModerationStatus,
  type CashStatus,
  type NeedStatus,
  type BannerArticle,
} from '../data/community-data'

const STORAGE_KEY = 'qswpoints.community.demo.v2'
const DEMO_ACTION_DATE = '2026-10-21'
const DAILY_CHECKIN_KEY = 'qswpoints.daily-checkin.v1'
export const DAILY_CHECKIN_POINTS = 5

type ActionResult = { ok: boolean; message: string }
type RedeemResult = ActionResult & { orderId?: string }

function todayKey(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = `${d.getMonth() + 1}`.padStart(2, '0')
  const day = `${d.getDate()}`.padStart(2, '0')
  return `${y}-${m}-${day}`
}

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

const defaultInteractionRules: InteractionRules = {
  likeThreshold: 5,
  likePoints: 5,
  commentThreshold: 3,
  commentPoints: 5,
}

const initialStateTemplate: CommunityState = {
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
  serviceRecords: [{ serviceId: 'elder', status: 'completed', date: '2026-10-18' }],
  customServices: [],
  customTopics: [],
  customRewards: [],
  orders: [
    { id: 'demo-order-coffee-001', rewardId: 'coffee', date: '2026-10-19', code: 'DEMO1001', status: 'unused' },
    { id: 'demo-order-haircut-001', rewardId: 'haircut', date: '2026-10-20', code: 'DEMO1002', status: 'used' },
    { id: 'demo-order-vegetable-001', rewardId: 'vegetable', date: '2026-10-20', code: 'DEMO1003', status: 'unused' },
  ],
  votes: [],
  feedbacks: seedFeedbacks.map(i => ({ ...i })),
  posts: seedPosts.map(p => ({ ...p, comments: p.comments.map(c => ({ ...c })) })),
  needs: seedNeeds.map(n => ({ ...n })),
  activitySignups: [],
  activitySignupNotes: {},
  activityArticles: {},
  cashRequests: seedCashRequests.map(r => ({ ...r })),
  customActivities: [],
  bannerArticles: defaultBannerArticles.map(a => ({ ...a })),
  programs: [
    {
      id: 'program-demo-1',
      activityId: 'act-festival',
      applicant: '张阿姨',
      programType: '舞蹈',
      programName: '扇子舞《茉莉花》',
      note: '6 人队伍，每晚 19:00 后可在广场排练，需要一张 4 × 4 米地垫。',
      date: '2026-10-22',
    },
  ],
  transactions: [
    { id: 'demo-transaction-elder', title: '历史积分：长者智能助餐协助', date: '2026-10-18', amount: 120, type: 'earn' },
    { id: 'demo-transaction-deliberation', title: '历史积分：文明宣传志愿服务', date: '2026-10-19', amount: 160, type: 'earn' },
    { id: 'demo-transaction-garden', title: '历史积分：社区花园共建', date: '2026-10-20', amount: 300, type: 'earn' },
    { id: 'demo-transaction-coffee', title: '兑换：邻里咖啡体验券', date: '2026-10-19', amount: -60, type: 'spend' },
    { id: 'demo-transaction-haircut', title: '兑换：便民理发服务券', date: '2026-10-20', amount: -80, type: 'spend' },
    { id: 'demo-transaction-vegetable', title: '兑换：新鲜蔬菜抵扣券', date: '2026-10-20', amount: -80, type: 'spend' },
  ],
}

export function createInitialCommunityState(): CommunityState {
  return {
    ...initialStateTemplate,
    interactionRules: { ...initialStateTemplate.interactionRules },
    interactionProgress: { ...initialStateTemplate.interactionProgress },
    serviceRecords: initialStateTemplate.serviceRecords.map(r => ({ ...r })),
    customServices: initialStateTemplate.customServices.map(s => ({ ...s, requirements: [...s.requirements] })),
    customTopics: initialStateTemplate.customTopics.map(t => ({ ...t, options: t.options.map(o => ({ ...o })) })),
    customRewards: initialStateTemplate.customRewards.map(r => ({ ...r, rules: [...r.rules] })),
    orders: initialStateTemplate.orders.map(o => ({ ...o })),
    votes: initialStateTemplate.votes.map(v => ({ ...v, optionIds: [...v.optionIds] })),
    feedbacks: initialStateTemplate.feedbacks.map(i => ({ ...i })),
    transactions: initialStateTemplate.transactions.map(t => ({ ...t })),
    posts: initialStateTemplate.posts.map(p => ({ ...p, comments: p.comments.map(c => ({ ...c })) })),
    needs: initialStateTemplate.needs.map(n => ({ ...n })),
    activitySignups: [...initialStateTemplate.activitySignups],
    activitySignupNotes: { ...initialStateTemplate.activitySignupNotes },
    activityArticles: { ...initialStateTemplate.activityArticles },
    cashRequests: initialStateTemplate.cashRequests.map(r => ({ ...r })),
    customActivities: initialStateTemplate.customActivities.map(a => ({ ...a })),
    bannerArticles: initialStateTemplate.bannerArticles.map(a => ({ ...a })),
    programs: initialStateTemplate.programs.map(p => ({ ...p })),
  }
}

// ---------- 存储读写（兼容 uniapp 与 H5） ----------
function storageGet(key: string): string | null {
  try {
    // #ifdef MP-WEIXIN
    const v = uni.getStorageSync(key)
    return v === '' || v == null ? null : String(v)
    // #endif
    // #ifndef MP-WEIXIN
    return localStorage.getItem(key)
    // #endif
  } catch {
    return null
  }
}

function storageSet(key: string, value: string): void {
  try {
    // #ifdef MP-WEIXIN
    uni.setStorageSync(key, value)
    // #endif
    // #ifndef MP-WEIXIN
    localStorage.setItem(key, value)
    // #endif
  } catch {
    /* 存储不可用时保留内存态 */
  }
}

function storageRemove(key: string): void {
  try {
    // #ifdef MP-WEIXIN
    uni.removeStorageSync(key)
    // #endif
    // #ifndef MP-WEIXIN
    localStorage.removeItem(key)
    // #endif
  } catch {
    /* ignore */
  }
}

function isObject(v: unknown): v is Record<string, any> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function normalizeBannerArticles(value: unknown): BannerArticle[] {
  if (!Array.isArray(value)) return defaultBannerArticles.map(a => ({ ...a }))
  const valid = value.filter((a: any) => isObject(a) && typeof a.id === 'string' && typeof a.title === 'string' && typeof a.content === 'string').map(a => ({ ...a }))
  return valid.length ? valid : defaultBannerArticles.map(a => ({ ...a }))
}

function readStoredState(): CommunityState {
  const raw = storageGet(STORAGE_KEY)
  if (!raw) return createInitialCommunityState()
  try {
    const parsed: any = JSON.parse(raw)
    if (!isObject(parsed)) return createInitialCommunityState()
    // 旧版本字段补齐（与原 React 版一致）
    const base = createInitialCommunityState()
    const merged: CommunityState = {
      ...base,
      ...parsed,
      interactionRules: { ...base.interactionRules, ...(isObject(parsed.interactionRules) ? parsed.interactionRules : {}) },
      interactionProgress: { ...base.interactionProgress, ...(isObject(parsed.interactionProgress) ? parsed.interactionProgress : {}) },
      feedbacks: Array.isArray(parsed.feedbacks) ? parsed.feedbacks : base.feedbacks,
      posts: Array.isArray(parsed.posts) ? parsed.posts : base.posts,
      needs: Array.isArray(parsed.needs) ? parsed.needs : base.needs,
      orders: Array.isArray(parsed.orders) ? parsed.orders : base.orders,
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : base.transactions,
      cashRequests: Array.isArray(parsed.cashRequests) ? parsed.cashRequests : base.cashRequests,
      activitySignups: Array.isArray(parsed.activitySignups) ? parsed.activitySignups : [],
      activitySignupNotes: isObject(parsed.activitySignupNotes) ? parsed.activitySignupNotes : {},
      activityArticles: isObject(parsed.activityArticles) ? parsed.activityArticles : {},
      customServices: Array.isArray(parsed.customServices) ? parsed.customServices : [],
      customTopics: Array.isArray(parsed.customTopics) ? parsed.customTopics : [],
      customRewards: Array.isArray(parsed.customRewards) ? parsed.customRewards : [],
      customActivities: Array.isArray(parsed.customActivities) ? parsed.customActivities : [],
      programs: Array.isArray(parsed.programs) ? parsed.programs : base.programs,
      bannerArticles: normalizeBannerArticles(parsed.bannerArticles),
      votes: Array.isArray(parsed.votes) ? parsed.votes : [],
      serviceRecords: Array.isArray(parsed.serviceRecords) ? parsed.serviceRecords : base.serviceRecords,
    }
    return merged
  } catch {
    return createInitialCommunityState()
  }
}

function persistState(state: CommunityState): void {
  storageSet(STORAGE_KEY, JSON.stringify(state))
}

// ---------- 派生辅助 ----------
function allServices(state: CommunityState): CommunityService[] {
  return [...state.customServices, ...seedServices]
}
function allTopics(state: CommunityState): CommunityTopic[] {
  return [...state.customTopics, ...seedTopics]
}
function allRewards(state: CommunityState): CommunityReward[] {
  return [...state.customRewards, ...seedRewards]
}
function countClaimedStock(state: CommunityState, rewardId: string): number {
  return state.orders.filter(o => o.rewardId === rewardId).length
}
function countServicePlaces(state: CommunityState, serviceId: string): number {
  return state.serviceRecords.filter(r => r.serviceId === serviceId).length
}
function nextDemoCode(state: CommunityState): string {
  const latest = state.orders.reduce((max, o) => {
    const m = /^DEMO(\d{4})$/.exec(o.code)
    return m ? Math.max(max, Number(m[1])) : max
  }, 1000)
  return `DEMO${String(latest + 1).padStart(4, '0')}`
}
function applyEarn(state: CommunityState, amount: number, title: string): Partial<CommunityState> {
  if (!Number.isFinite(amount) || amount <= 0) return {}
  return {
    balance: state.balance + amount,
    totalEarned: state.totalEarned + amount,
    transactions: [
      ...state.transactions,
      { id: createId('interaction-earn'), title, date: DEMO_ACTION_DATE, amount, type: 'earn' },
    ],
  }
}

// ---------- 全局单例 store ----------
const state = reactive<CommunityState>(readStoredState())

function commit(next: CommunityState): void {
  Object.keys(next).forEach(key => {
    ;(state as any)[key] = (next as any)[key]
  })
  persistState(state as CommunityState)
}

export function useCommunity() {
  const services = computed(() => allServices(state))
  const rewards = computed(() => allRewards(state))
  const topics = computed(() => allTopics(state))
  const activities = computed(() =>
    [...state.customActivities, ...seedActivities].map(a =>
      state.activityArticles[a.id] ? { ...a, article: state.activityArticles[a.id] } : a
    )
  )

  function enroll(id: string): ActionResult {
    const service = allServices(state).find(s => s.id === id)
    if (!service) return { ok: false, message: '未找到该活动。' }
    if (state.serviceRecords.some(r => r.serviceId === service.id)) return { ok: false, message: '您已报名或完成过该活动。' }
    const remaining = service.capacity - service.enrolled - countServicePlaces(state, service.id)
    if (remaining <= 0) return { ok: false, message: '该活动名额已满。' }
    commit({
      ...(state as CommunityState),
      serviceRecords: [...state.serviceRecords, { serviceId: service.id, status: 'registered', date: DEMO_ACTION_DATE }],
    })
    return { ok: true, message: '报名成功；完成服务后可领取积分。' }
  }

  function completeService(id: string): ActionResult {
    const service = allServices(state).find(s => s.id === id)
    if (!service) return { ok: false, message: '未找到该活动。' }
    const record = state.serviceRecords.find(r => r.serviceId === service.id)
    if (!record) return { ok: false, message: '请先报名该活动。' }
    if (record.status === 'completed') return { ok: false, message: '该活动已完成，积分不可重复领取。' }
    commit({
      ...(state as CommunityState),
      balance: state.balance + service.points,
      totalEarned: state.totalEarned + service.points,
      serviceRecords: state.serviceRecords.map(r => r.serviceId === service.id ? { ...r, status: 'completed' as const, date: DEMO_ACTION_DATE } : r),
      transactions: [...state.transactions, { id: createId(`service-${service.id}`), title: `服务完成：${service.title}`, date: DEMO_ACTION_DATE, amount: service.points, type: 'earn' }],
    })
    return { ok: true, message: `服务完成，已获得 ${service.points} 积分。` }
  }

  function addService(input: any): ActionResult {
    if (!input.title?.trim()) return { ok: false, message: '请填写服务名称。' }
    const id = input.id || `svc-${Date.now()}`
    const service: CommunityService = {
      id,
      title: input.title.trim(),
      category: input.category || '社区服务',
      description: input.description || '',
      time: input.time || '',
      location: input.location || '',
      points: Number.isFinite(input.points) ? input.points : 0,
      capacity: Number.isFinite(input.capacity) ? input.capacity : 0,
      enrolled: 0,
      duration: input.duration || '',
      requirements: Array.isArray(input.requirements) ? input.requirements : [],
      image: input.image || undefined,
    }
    commit({ ...(state as CommunityState), customServices: [service, ...state.customServices] })
    return { ok: true, message: '服务项目已新增，居民端可见。' }
  }

  function updateService(id: string, input: Partial<CommunityService>): ActionResult {
    if (!state.customServices.some(s => s.id === id)) return { ok: false, message: '该服务不是后台新增项目，无法修改。' }
    commit({ ...(state as CommunityState), customServices: state.customServices.map(s => s.id === id ? { ...s, ...input, id } : s) })
    return { ok: true, message: '服务项目已更新。' }
  }

  function removeService(id: string): ActionResult {
    if (!state.customServices.some(s => s.id === id)) return { ok: false, message: '该服务不是后台新增项目，无法删除。' }
    commit({ ...(state as CommunityState), customServices: state.customServices.filter(s => s.id !== id) })
    return { ok: true, message: '服务项目已删除。' }
  }

  function redeem(id: string): RedeemResult {
    const reward = allRewards(state).find(r => r.id === id)
    if (!reward) return { ok: false, message: '未找到该权益。' }
    const remaining = reward.stock - countClaimedStock(state, reward.id)
    if (remaining <= 0) return { ok: false, message: '该权益库存不足。' }
    if (state.balance < reward.points) return { ok: false, message: '积分余额不足。' }
    const orderId = createId(`order-${reward.id}`)
    const code = nextDemoCode(state)
    commit({
      ...(state as CommunityState),
      balance: state.balance - reward.points,
      totalSpent: state.totalSpent + reward.points,
      orders: [...state.orders, { id: orderId, rewardId: reward.id, date: DEMO_ACTION_DATE, code, status: 'unused' }],
      transactions: [...state.transactions, { id: createId(`redemption-${reward.id}`), title: `兑换：${reward.title}`, date: DEMO_ACTION_DATE, amount: -reward.points, type: 'spend' }],
    })
    return { ok: true, message: '兑换成功，已生成兑换码。', orderId }
  }

  function castVote(id: string, optionIds: string[]): ActionResult {
    const topic = allTopics(state).find(t => t.id === id)
    if (!topic) return { ok: false, message: '未找到该议题。' }
    if (!Array.isArray(optionIds) || optionIds.length === 0) return { ok: false, message: '请选择至少一个选项。' }
    if (new Set(optionIds).size !== optionIds.length) return { ok: false, message: '请勿重复选择同一选项。' }
    if (!topic.multiple && optionIds.length !== 1) return { ok: false, message: '该议题为单选，请选择一个选项。' }
    if (topic.multiple && optionIds.length > 2) return { ok: false, message: '该议题最多可选择两个选项。' }
    if (!optionIds.every(oid => topic.options.some(o => o.id === oid))) return { ok: false, message: '所选内容不属于该议题。' }
    if (state.votes.some(v => v.topicId === topic.id)) return { ok: false, message: '您已投过该议题。' }
    commit({ ...(state as CommunityState), votes: [...state.votes, { topicId: topic.id, optionIds: [...optionIds], date: DEMO_ACTION_DATE }] })
    return { ok: true, message: '投票成功，感谢参与社区共建。' }
  }

  function saveBannerArticle(input: any): ActionResult {
    if (!input.title?.trim()) return { ok: false, message: '请填写文章标题。' }
    const id = input.id || `banner-${Date.now()}`
    const article: BannerArticle = {
      id,
      title: input.title.trim(),
      cover: input.cover || '',
      source: input.source?.trim() || '清水湾社区',
      publishDate: input.publishDate || DEMO_ACTION_DATE,
      content: input.content || '',
      updatedAt: DEMO_ACTION_DATE,
    }
    const exists = state.bannerArticles.some(a => a.id === id)
    commit({
      ...(state as CommunityState),
      bannerArticles: exists ? state.bannerArticles.map(a => a.id === id ? article : a) : [article, ...state.bannerArticles],
    })
    return { ok: true, message: exists ? '轮播内容已更新，居民端首页同步。' : '轮播已新增，居民端首页可见。' }
  }

  function removeBannerArticle(id: string): ActionResult {
    if (state.bannerArticles.length <= 1) return { ok: false, message: '至少保留一条首页轮播。' }
    commit({ ...(state as CommunityState), bannerArticles: state.bannerArticles.filter(a => a.id !== id) })
    return { ok: true, message: '轮播已删除。' }
  }

  function reorderBannerArticles(orderedIds: string[]): ActionResult {
    const map = new Map(state.bannerArticles.map(a => [a.id, a]))
    const next = orderedIds.map(id => map.get(id)).filter(Boolean) as BannerArticle[]
    state.bannerArticles.forEach(a => { if (!orderedIds.includes(a.id)) next.push(a) })
    commit({ ...(state as CommunityState), bannerArticles: next })
    return { ok: true, message: '轮播顺序已更新。' }
  }

  function addTopic(input: any): ActionResult {
    if (!input.title?.trim()) return { ok: false, message: '请填写议题标题。' }
    if (!Array.isArray(input.options) || input.options.length < 2) return { ok: false, message: '请至少填写两个投票选项。' }
    const id = input.id || `topic-${Date.now()}`
    const topic: CommunityTopic = {
      id,
      title: input.title.trim(),
      tag: input.tag?.trim() || '社区共建',
      description: input.description?.trim() || '',
      deadline: input.deadline?.trim() || '长期征集',
      participants: Number.isFinite(input.participants) ? input.participants : 0,
      multiple: Boolean(input.multiple),
      options: input.options.map((o: any) => ({ id: o.id || `opt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, label: o.label, votes: typeof o.votes === 'number' && Number.isFinite(o.votes) ? o.votes : 0 })),
    }
    const exists = state.customTopics.some(t => t.id === id)
    commit({ ...(state as CommunityState), customTopics: exists ? state.customTopics.map(t => t.id === id ? topic : t) : [topic, ...state.customTopics] })
    return { ok: true, message: exists ? '议题已更新，居民端同步。' : '议题已新增，居民端可见。' }
  }

  function updateTopic(id: string, input: any): ActionResult {
    if (!state.customTopics.some(t => t.id === id)) return { ok: false, message: '只能编辑后台新增的议题。' }
    const patch: any = { ...input, id }
    if (input.options) {
      patch.options = input.options.map((o: any, i: number) => ({ id: o.id || `opt-${Date.now()}-${i}`, label: o.label, votes: typeof o.votes === 'number' && Number.isFinite(o.votes) ? o.votes : 0 }))
    }
    commit({ ...(state as CommunityState), customTopics: state.customTopics.map(t => t.id === id ? { ...t, ...patch, id } : t) })
    return { ok: true, message: '议题已更新，居民端同步。' }
  }

  function removeTopic(id: string): ActionResult {
    commit({ ...(state as CommunityState), customTopics: state.customTopics.filter(t => t.id !== id), votes: state.votes.filter(v => v.topicId !== id) })
    return { ok: true, message: '议题已删除。' }
  }

  function submitFeedback(input: { category: FeedbackCategory; title: string; content: string; contact: string; anonymous: boolean }): ActionResult {
    const title = input.title.trim()
    const content = input.content.trim()
    if (!title) return { ok: false, message: '请填写意见标题。' }
    if (title.length > 40) return { ok: false, message: '标题不超过 40 字。' }
    if (!content) return { ok: false, message: '请填写意见内容。' }
    if (content.length > 500) return { ok: false, message: '意见内容不超过 500 字。' }
    commit({
      ...(state as CommunityState),
      feedbacks: [{
        id: createId('feedback'),
        category: input.category,
        title,
        content,
        author: input.anonymous ? '匿名居民' : '林晓',
        contact: input.anonymous ? undefined : input.contact.trim() || undefined,
        anonymous: input.anonymous,
        status: '待处理' as const,
        date: DEMO_ACTION_DATE,
      }, ...state.feedbacks],
    })
    return { ok: true, message: '意见已投入意见箱，感谢您的反馈。' }
  }

  function replyFeedback(id: string, reply: string, status: '处理中' | '已回复' | '已归档'): ActionResult {
    const text = reply.trim()
    if (!state.feedbacks.some(f => f.id === id)) return { ok: false, message: '未找到该意见反馈。' }
    if (status === '已回复' && !text) return { ok: false, message: '标记为已回复时请填写回复内容。' }
    commit({ ...(state as CommunityState), feedbacks: state.feedbacks.map(f => f.id === id ? { ...f, status, reply: text || f.reply } : f) })
    return { ok: true, message: '意见反馈已更新，居民端可见处理结果。' }
  }

  function removeFeedback(id: string): ActionResult {
    commit({ ...(state as CommunityState), feedbacks: state.feedbacks.filter(f => f.id !== id) })
    return { ok: true, message: '意见反馈已删除。' }
  }

  function addReward(input: any): ActionResult {
    if (!input.title?.trim()) return { ok: false, message: '请填写权益名称。' }
    const id = input.id || `reward-${Date.now()}`
    const reward: CommunityReward = {
      id,
      title: input.title.trim(),
      category: input.category || '公共服务',
      provider: input.provider?.trim() || '清水湾社区',
      points: Number.isFinite(input.points) ? input.points : 0,
      stock: Number.isFinite(input.stock) ? input.stock : 0,
      description: input.description?.trim() || '',
      rules: Array.isArray(input.rules) ? input.rules : [],
      image: input.image || undefined,
    }
    const exists = state.customRewards.some(r => r.id === id)
    commit({ ...(state as CommunityState), customRewards: exists ? state.customRewards.map(r => r.id === id ? reward : r) : [reward, ...state.customRewards] })
    return { ok: true, message: exists ? '权益已更新，居民端同步。' : '权益已新增，居民端兑换页可见。' }
  }

  function updateReward(id: string, input: Partial<CommunityReward>): ActionResult {
    if (!state.customRewards.some(r => r.id === id)) return { ok: false, message: '只能编辑后台新增的权益。' }
    commit({ ...(state as CommunityState), customRewards: state.customRewards.map(r => r.id === id ? { ...r, ...input, id } : r) })
    return { ok: true, message: '权益已更新，居民端同步。' }
  }

  function removeReward(id: string): ActionResult {
    commit({ ...(state as CommunityState), customRewards: state.customRewards.filter(r => r.id !== id) })
    return { ok: true, message: '权益已删除。' }
  }

  function hasCheckedInToday(): boolean {
    return storageGet(DAILY_CHECKIN_KEY) === todayKey()
  }

  function claimDailyCheckIn(): ActionResult {
    if (storageGet(DAILY_CHECKIN_KEY) === todayKey()) return { ok: false, message: '今天已经签到过啦，明天再来。' }
    commit({
      ...(state as CommunityState),
      balance: state.balance + DAILY_CHECKIN_POINTS,
      totalEarned: state.totalEarned + DAILY_CHECKIN_POINTS,
      transactions: [...state.transactions, { id: createId('daily-checkin'), title: '每日登录签到', date: todayKey(), amount: DAILY_CHECKIN_POINTS, type: 'earn' }],
    })
    storageSet(DAILY_CHECKIN_KEY, todayKey())
    return { ok: true, message: `签到成功，获得 ${DAILY_CHECKIN_POINTS} 积分。` }
  }

  function reset(): void {
    commit(createInitialCommunityState())
    storageRemove(DAILY_CHECKIN_KEY)
  }

  function saveInteractionRules(rules: InteractionRules): ActionResult {
    if (![rules.likeThreshold, rules.likePoints, rules.commentThreshold, rules.commentPoints].every(n => typeof n === 'number' && Number.isFinite(n) && n >= 0)) {
      return { ok: false, message: '请填写有效的积分规则数值。' }
    }
    commit({
      ...(state as CommunityState),
      interactionRules: {
        likeThreshold: Math.floor(rules.likeThreshold),
        likePoints: Math.floor(rules.likePoints),
        commentThreshold: Math.floor(rules.commentThreshold),
        commentPoints: Math.floor(rules.commentPoints),
      },
    })
    return { ok: true, message: '互动积分规则已保存。' }
  }

  function likePost(id: string): ActionResult {
    const post = state.posts.find(p => p.id === id)
    if (!post) return { ok: false, message: '未找到该动态。' }
    if (post.status !== '已发布') return { ok: false, message: '该动态审核通过后才能点赞。' }
    const rules = state.interactionRules
    const nextLikes = state.interactionProgress.likes + 1
    const tier = rules.likeThreshold > 0 ? Math.floor(nextLikes / rules.likeThreshold) : state.interactionProgress.rewardedLikeTiers
    const earnedTiers = tier - state.interactionProgress.rewardedLikeTiers
    const reward = earnedTiers > 0 ? earnedTiers * rules.likePoints : 0
    const ledger = applyEarn(state as CommunityState, reward, `互动奖励：累计点赞 ${nextLikes} 次`)
    commit({
      ...(state as CommunityState),
      ...ledger,
      posts: state.posts.map(p => p.id === id ? { ...p, likes: p.likes + 1 } : p),
      interactionProgress: { ...state.interactionProgress, likes: nextLikes, rewardedLikeTiers: tier },
    })
    return { ok: true, message: reward > 0 ? `已点赞，累计互动达标，获得 ${reward} 积分。` : '已点赞。' }
  }

  function addComment(postId: string, content: string): ActionResult {
    const text = content.trim()
    if (!text) return { ok: false, message: '请输入评论内容。' }
    if (text.length > 200) return { ok: false, message: '评论不超过 200 字。' }
    if (!state.posts.some(p => p.id === postId)) return { ok: false, message: '未找到该动态。' }
    const rules = state.interactionRules
    const nextComments = state.interactionProgress.comments + 1
    const tier = rules.commentThreshold > 0 ? Math.floor(nextComments / rules.commentThreshold) : state.interactionProgress.rewardedCommentTiers
    const earnedTiers = tier - state.interactionProgress.rewardedCommentTiers
    const reward = earnedTiers > 0 ? earnedTiers * rules.commentPoints : 0
    const ledger = applyEarn(state as CommunityState, reward, `互动奖励：累计评论 ${nextComments} 次`)
    commit({
      ...(state as CommunityState),
      ...ledger,
      posts: state.posts.map(p => p.id === postId ? {
        ...p,
        comments: [...p.comments, { id: createId('comment'), author: '林晓', content: text, status: '已发布' as const }],
      } : p),
      interactionProgress: { ...state.interactionProgress, comments: nextComments, rewardedCommentTiers: tier },
    })
    return { ok: true, message: reward > 0 ? `评论已发布，累计互动达标，获得 ${reward} 积分。` : '评论已发布。' }
  }

  function publishPost(content: string, image?: string): ActionResult {
    const text = content.trim()
    if (!text) return { ok: false, message: '请输入动态内容。' }
    if (text.length > 300) return { ok: false, message: '动态不超过 300 字。' }
    commit({
      ...(state as CommunityState),
      posts: [{ id: createId('post'), author: '林晓', content: text, image, likes: 0, date: DEMO_ACTION_DATE, status: '已发布' as const, comments: [] }, ...state.posts],
    })
    return { ok: true, message: '动态已发布，邻里动态中可见。' }
  }

  function publishNeed(input: { category: NeedCategory; title: string; description: string; expectTime: string; points: number }): ActionResult {
    const title = input.title.trim()
    if (!title) return { ok: false, message: '请填写需求标题。' }
    if (title.length > 40) return { ok: false, message: '标题不超过 40 字。' }
    if (!input.expectTime.trim()) return { ok: false, message: '请填写期望时间。' }
    commit({
      ...(state as CommunityState),
      needs: [{ id: createId('need'), category: input.category, title, description: input.description.trim(), expectTime: input.expectTime.trim(), points: Number.isFinite(input.points) ? input.points : 0, requester: '林晓', status: '待审核' as const, date: DEMO_ACTION_DATE }, ...state.needs],
    })
    return { ok: true, message: '需求已提交，待社区审核后发布。' }
  }

  function respondNeed(id: string): ActionResult {
    const need = state.needs.find(n => n.id === id)
    if (!need) return { ok: false, message: '未找到该需求。' }
    if (need.status !== '待响应') return { ok: false, message: '该需求已被响应或已关闭。' }
    commit({ ...(state as CommunityState), needs: state.needs.map(n => n.id === id ? { ...n, status: '处理中' as const, responder: '志愿者林晓' } : n) })
    return { ok: true, message: '响应成功，已记录响应人。' }
  }

  function completeNeed(id: string, image?: string, note?: string): ActionResult {
    const need = state.needs.find(n => n.id === id)
    if (!need) return { ok: false, message: '未找到该需求。' }
    if (need.status !== '处理中') return { ok: false, message: '仅处理中的需求可标记完成。' }
    const completionNote = (note ?? '').trim()
    commit({
      ...(state as CommunityState),
      needs: state.needs.map(n => n.id === id ? { ...n, status: '已完成' as const, ...(image ? { completionImage: image } : {}), ...(completionNote ? { completionNote } : {}) } : n),
      balance: state.balance + need.points,
      totalEarned: state.totalEarned + need.points,
      transactions: [...state.transactions, { id: createId('need-earn'), title: `服务完成：${need.title}`, date: DEMO_ACTION_DATE, amount: need.points, type: 'earn' }],
    })
    return { ok: true, message: `服务已完成，获得 ${need.points} 积分。` }
  }

  function signupActivity(id: string, note?: string): ActionResult {
    const activity = [...seedActivities, ...state.customActivities].find(a => a.id === id)
    if (!activity) return { ok: false, message: '未找到该活动。' }
    if (state.activitySignups.includes(id)) return { ok: false, message: '您已报名该活动。' }
    const remaining = activity.quota - activity.enrolled - state.activitySignups.filter(s => s === id).length
    if (remaining <= 0) return { ok: false, message: '该活动名额已满。' }
    const rawCost = Number(activity.costPoints ?? 0)
    const cost = Number.isFinite(rawCost) && rawCost > 0 ? Math.floor(rawCost) : 0
    if (cost > state.balance) return { ok: false, message: `报名需 ${cost} 积分，当前积分不足（余额 ${state.balance}）。` }
    const trimmedNote = (note ?? '').trim()
    const reward = Number.isFinite(activity.points) && activity.points > 0 ? Math.floor(activity.points) : 0
    const nextTransactions: CommunityTransaction[] = [...state.transactions]
    let balance = state.balance
    let totalSpent = state.totalSpent
    let totalEarned = state.totalEarned
    if (cost > 0) {
      nextTransactions.push({ id: createId('activity-cost'), title: `报名扣减：${activity.title}`, date: DEMO_ACTION_DATE, amount: -cost, type: 'spend' })
      balance -= cost
      totalSpent += cost
    }
    if (reward > 0) {
      nextTransactions.push({ id: createId('activity-reward'), title: `参与奖励：${activity.title}`, date: DEMO_ACTION_DATE, amount: reward, type: 'earn' })
      balance += reward
      totalEarned += reward
    }
    commit({
      ...(state as CommunityState),
      balance, totalEarned, totalSpent, transactions: nextTransactions,
      activitySignups: [...state.activitySignups, id],
      activitySignupNotes: trimmedNote ? { ...state.activitySignupNotes, [id]: trimmedNote } : state.activitySignupNotes,
    })
    const parts = ['报名成功，请按时参加。']
    if (cost > 0) parts.push(`已扣 ${cost} 积分`)
    if (reward > 0) parts.push(`获得 ${reward} 积分`)
    return { ok: true, message: parts.join('') }
  }

  function publishActivity(input: any): ActionResult {
    const title = input.title.trim()
    if (!title) return { ok: false, message: '请填写活动名称。' }
    if (title.length > 30) return { ok: false, message: '活动名称不超过 30 字。' }
    if (!input.date.trim()) return { ok: false, message: '请填写活动时间。' }
    if (!input.location.trim()) return { ok: false, message: '请填写活动地点。' }
    if (!Number.isFinite(input.quota) || input.quota <= 0) return { ok: false, message: '请填写有效的活动名额。' }
    if (!Number.isFinite(input.points) || input.points < 0) return { ok: false, message: '请填写有效的参与积分。' }
    const rawCost = Number(input.costPoints ?? 0)
    if (!Number.isFinite(rawCost) || rawCost < 0) return { ok: false, message: '请填写有效的报名扣减积分。' }
    commit({
      ...(state as CommunityState),
      customActivities: [{
        id: createId('activity'), title, type: input.type, description: input.description.trim(), date: input.date.trim(),
        location: input.location.trim(), quota: input.quota, enrolled: 0, points: input.points, costPoints: rawCost,
        status: '报名中' as const, image: input.image || undefined,
      }, ...state.customActivities],
    })
    return { ok: true, message: '活动已发布，居民端可见。' }
  }

  function saveActivityArticle(id: string, content: string): ActionResult {
    if (![...seedActivities, ...state.customActivities].some(a => a.id === id)) return { ok: false, message: '未找到该活动。' }
    commit({ ...(state as CommunityState), activityArticles: { ...state.activityArticles, [id]: content } })
    return { ok: true, message: '活动回顾已保存。' }
  }

  function submitProgram(input: { activityId: string; programType: string; programName: string; note: string }): ActionResult {
    if (![...seedActivities, ...state.customActivities].some(a => a.id === input.activityId)) return { ok: false, message: '未找到该活动。' }
    if (!input.programName.trim()) return { ok: false, message: '请填写节目名称。' }
    if (state.programs.some(p => p.activityId === input.activityId)) return { ok: false, message: '您已提交过该活动的节目。' }
    commit({
      ...(state as CommunityState),
      programs: [{ id: createId('program'), activityId: input.activityId, applicant: '林晓', programType: input.programType, programName: input.programName.trim(), note: input.note.trim(), date: DEMO_ACTION_DATE }, ...state.programs],
    })
    return { ok: true, message: '节目已提交，社区将联系确认彩排安排。' }
  }

  function requestCash(points: number): ActionResult {
    if (!Number.isFinite(points) || points <= 0) return { ok: false, message: '请输入有效的积分数。' }
    if (points > state.balance) return { ok: false, message: '可用积分不足。' }
    commit({
      ...(state as CommunityState),
      cashRequests: [{ id: createId('cash'), points, amount: Math.round((points / 10) * 100) / 100, date: DEMO_ACTION_DATE, status: '待审核' as const }, ...state.cashRequests],
    })
    return { ok: true, message: '兑换申请已提交，待社区审核。' }
  }

  function review(target: 'post' | 'comment' | 'need' | 'cash', id: string, next: ModerationStatus | CashStatus | NeedStatus, commentPostId?: string, points?: number): ActionResult {
    if (target === 'post') {
      commit({ ...(state as CommunityState), posts: state.posts.map(p => p.id === id ? { ...p, status: next as ModerationStatus } : p) })
      return { ok: true, message: `动态已${next}。` }
    }
    if (target === 'comment') {
      if (!commentPostId) return { ok: false, message: '缺少评论所属动态。' }
      commit({
        ...(state as CommunityState),
        posts: state.posts.map(p => p.id === commentPostId ? { ...p, comments: p.comments.map(c => c.id === id ? { ...c, status: next as ModerationStatus } : c) } : p),
      })
      return { ok: true, message: `评论已${next}。` }
    }
    if (target === 'need') {
      const reviewedPoints = typeof points === 'number' && Number.isFinite(points) ? Math.max(0, Math.floor(points)) : null
      commit({
        ...(state as CommunityState),
        needs: state.needs.map(n => n.id === id ? { ...n, status: next as NeedStatus, ...(reviewedPoints !== null ? { points: reviewedPoints } : {}) } : n),
      })
      return { ok: true, message: reviewedPoints !== null ? `服务需求已${next}，积分核定为 ${reviewedPoints} 分。` : `服务需求已${next}。` }
    }
    commit({ ...(state as CommunityState), cashRequests: state.cashRequests.map(r => r.id === id ? { ...r, status: next as CashStatus } : r) })
    return { ok: true, message: `兑换申请已${next}。` }
  }

  return {
    state,
    services,
    rewards,
    topics,
    activities,
    bannerArticles: computed(() => state.bannerArticles),
    saveBannerArticle, removeBannerArticle, reorderBannerArticles,
    enroll, completeService, addService, updateService, removeService,
    addTopic, updateTopic, removeTopic,
    submitFeedback, replyFeedback, removeFeedback,
    addReward, updateReward, removeReward,
    redeem, castVote, claimDailyCheckIn, hasCheckedInToday, reset,
    likePost, addComment, publishPost, saveInteractionRules,
    publishNeed, respondNeed, completeNeed,
    signupActivity, publishActivity, saveActivityArticle, submitProgram,
    requestCash, review,
  }
}
