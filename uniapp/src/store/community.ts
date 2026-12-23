import { computed, reactive, ref } from 'vue'
import { promptLogin } from './auth-prompt'
import { ensureResidentSession, hasResidentToken, request, ResidentApiError, uploadResidentImage } from '../../api/http'
import { resolveCatalogAssets } from '../data/assets'
import type { CommunityState, FeedbackCategory, NeedCategory, RewardOrder } from '../data/community-data'

type ActionResult = { ok: boolean; message: string; needLogin?: boolean }
type RedeemResult = ActionResult & { orderId?: string; order?: RewardOrder }

const ready = ref(false)
const checkedInToday = ref(false)
const loading = ref(false)
const loadError = ref('')
const state = reactive<CommunityState>({
  balance: 0, totalEarned: 0, totalSpent: 0,
  interactionRules: { likeThreshold: 0, likePoints: 0, commentThreshold: 0, commentPoints: 0 },
  interactionProgress: { likes: 0, comments: 0, rewardedLikeTiers: 0, rewardedCommentTiers: 0 },
  serviceRecords: [], customServices: [], customTopics: [], customRewards: [], orders: [], votes: [],
  feedbacks: [], transactions: [], posts: [], needs: [], notices: [], hiddenHomeEntries: [],
  activitySignups: [], activitySignupNotes: {}, activitySignupRecords: [], activityArticles: {},
  cashRequests: [], customActivities: [], programs: [], bannerArticles: [],
})

let refreshVersion = 0

export async function refreshCommunity() {
  const version = ++refreshVersion
  loading.value = true
  loadError.value = ''
  try {
    if (!hasResidentToken()) {
      await loadPublicCatalogs(version)
    } else {
      try {
        await ensureResidentSession()
        const snapshot = resolveCatalogAssets(await request<any>('/community/snapshot'))
        if (version !== refreshVersion) return
        commit({
          residentId: snapshot.resident?.id, resident: snapshot.resident, notices: snapshot.notices ?? [], hiddenHomeEntries: snapshot.hiddenHomeEntries ?? [], balance: snapshot.balance, totalEarned: snapshot.totalEarned, totalSpent: snapshot.totalSpent,
          pointsEnabled: snapshot.pointsEnabled !== false,
          interactionRules: snapshot.interactionRules, interactionProgress: snapshot.interactionProgress,
          serviceRecords: snapshot.serviceRecords, customServices: snapshot.catalogServices, customRewards: snapshot.catalogRewards,
          customTopics: snapshot.catalogTopics, customActivities: snapshot.catalogActivities, orders: snapshot.orders, votes: snapshot.votes,
          feedbacks: snapshot.feedbacks, transactions: snapshot.transactions, posts: snapshot.posts, needs: snapshot.needs,
          activitySignups: snapshot.activitySignups, activitySignupNotes: snapshot.activitySignupNotes, activitySignupRecords: snapshot.activitySignupRecords || [], activityArticles: snapshot.activityArticles,
          programs: snapshot.programs, bannerArticles: snapshot.bannerArticles, cashRequests: snapshot.cashRequests || [],
        })
        checkedInToday.value = Boolean(snapshot.checkedInToday)
      } catch (error) {
        // A stale/revoked token is removed by the API layer. Return to anonymous browsing
        // instead of creating another login session.
        if (error instanceof ResidentApiError && error.status === 401 && !hasResidentToken()) {
          await loadPublicCatalogs(version)
        } else {
          throw error
        }
      }
    }
    if (version === refreshVersion) ready.value = true
  } catch (error) {
    if (version === refreshVersion) loadError.value = error instanceof Error ? error.message : '社区数据加载失败'
  } finally { if (version === refreshVersion) loading.value = false }
}

export async function initializeCommunity() {
  if (!ready.value) await refreshCommunity()
}

async function loadPublicCatalogs(version: number) {
  const catalogs = resolveCatalogAssets(await request<any>('/community/catalogs'))
  if (version !== refreshVersion) return
  commit({
    resident: undefined, residentId: undefined, balance: 0, totalEarned: 0, totalSpent: 0,
    interactionProgress: { likes: 0, comments: 0, rewardedLikeTiers: 0, rewardedCommentTiers: 0 },
    serviceRecords: [], orders: [], votes: [], feedbacks: [], transactions: [], posts: [], needs: [],
    activitySignups: [], activitySignupNotes: {}, activitySignupRecords: [], activityArticles: {},
    programs: [], cashRequests: [], hiddenHomeEntries: [],
    customServices: catalogs.services ?? [], customRewards: catalogs.rewards ?? [],
    customTopics: catalogs.topics ?? [], customActivities: catalogs.activities ?? [],
    bannerArticles: catalogs.banners ?? [], notices: catalogs.notices ?? [],
  })
  checkedInToday.value = false
}

function commit(next: Partial<CommunityState>): void {
  Object.assign(state, next)
}

const pendingActions = new Set<string>()
async function runAction(path: string, data?: unknown, prepare?: () => Promise<unknown>): Promise<RedeemResult> {
  if (pendingActions.has(path)) return { ok: false, message: '正在提交，请稍候。' }
  pendingActions.add(path)
  try {
    // Prompt before upload preparation so a guest never uploads an image before
    // explicitly authorizing a real resident session.
    if (!hasResidentToken()) {
      const loggedIn = await promptLogin({ reason: '登录后即可继续当前操作，首次登录将自动建立社区账号' })
      if (!loggedIn) return { ok: false, message: '', needLogin: true }
    }

    let result: { message: string; orderId?: string; order?: RewardOrder }
    try {
      await ensureResidentSession()
      result = await request<{ message: string; orderId?: string; order?: RewardOrder }>(`/community${path}`, 'POST', prepare ? await prepare() : data)
    } catch (error) {
      // A stored token may have expired between the preflight check and submit.
      // Ask for a fresh phone authorization once, then retry the original action.
      if (error instanceof ResidentApiError && error.status === 401 && !hasResidentToken()) {
        const loggedIn = await promptLogin({ reason: '登录状态已失效，请重新授权手机号后继续' })
        if (!loggedIn) return { ok: false, message: '', needLogin: true }
        await ensureResidentSession()
        result = await request<{ message: string; orderId?: string; order?: RewardOrder }>(`/community${path}`, 'POST', prepare ? await prepare() : data)
      } else {
        throw error
      }
    }

    await refreshCommunity()
    // The redemption itself succeeded even if the subsequent snapshot could not be loaded.
    const order = result.order
    if (order && !state.orders.some(item => item.id === order.id)) {
      state.orders.unshift(order)
    }
    return { ok: true, ...result }
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : '正在提交，请稍候。' }
  } finally {
    pendingActions.delete(path)
  }
}
export function useCommunity() {
  const isLoggedIn = computed(() => Boolean(state.resident?.id && hasResidentToken()))
  const services = computed(() => state.customServices)
  const rewards = computed(() => state.customRewards)
  const topics = computed(() => state.customTopics)
  const activities = computed(() => state.customActivities.map(activity => {
    const article = state.activityArticles[activity.id]
    return article ? { ...activity, article } : activity
  }))

  async function enroll(id: string): Promise<ActionResult> {
    return runAction(`/services/${encodeURIComponent(id)}/enroll`)
  }

  async function completeService(id: string): Promise<ActionResult> {
    return runAction(`/services/${encodeURIComponent(id)}/complete`)
  }

  async function redeem(id: string): Promise<RedeemResult> {
    return runAction(`/rewards/${encodeURIComponent(id)}/redeem`)
  }

  async function castVote(id: string, optionIds: string[]): Promise<ActionResult> {
    return runAction(`/topics/${encodeURIComponent(id)}/vote`, { optionIds })
  }

  async function submitFeedback(input: { category: FeedbackCategory; title: string; content: string; contact: string; anonymous: boolean }): Promise<ActionResult> {
    return runAction('/feedback', input)
  }

  async function claimDailyCheckIn(): Promise<ActionResult> {
    return runAction('/checkin')
  }

  async function likePost(id: string): Promise<ActionResult> {
    return runAction(`/posts/${encodeURIComponent(id)}/like`)
  }

  async function addComment(postId: string, content: string): Promise<ActionResult> {
    return runAction(`/posts/${encodeURIComponent(postId)}/comments`, { content })
  }

  async function publishPost(content: string, image?: string): Promise<ActionResult> {
    return runAction('/posts', undefined, async () => ({ content, image: image ? await uploadResidentImage(image) : undefined }))
  }

  async function publishNeed(input: { category: NeedCategory; title: string; description: string; expectTime: string; points: number }): Promise<ActionResult> {
    return runAction('/needs', input)
  }

  async function respondNeed(id: string): Promise<ActionResult> {
    return runAction(`/needs/${encodeURIComponent(id)}/respond`)
  }

  async function completeNeed(id: string, image?: string, note?: string): Promise<ActionResult> {
    return runAction(`/needs/${encodeURIComponent(id)}/complete`, undefined, async () => ({ image: image ? await uploadResidentImage(image) : undefined, note }))
  }

  async function signupActivity(id: string, note?: string): Promise<ActionResult> {
    return runAction(`/activities/${encodeURIComponent(id)}/signup`, { note })
  }

  async function submitProgram(input: { activityId: string; programType: string; programName: string; note: string }): Promise<ActionResult> {
    return runAction(`/activities/${encodeURIComponent(input.activityId)}/programs`, input)
  }

  return {
    state, ready, loading, loadError, initializeCommunity, refreshCommunity, checkedInToday, isLoggedIn,
    services, rewards, topics, activities, bannerArticles: computed(() => state.bannerArticles),
    enroll, completeService, redeem, castVote, submitFeedback, claimDailyCheckIn,
    likePost, addComment, publishPost, publishNeed, respondNeed, completeNeed, signupActivity, submitProgram,
  }
}

