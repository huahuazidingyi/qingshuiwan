<script setup lang="ts">
import AuthLoginModal from '../../components/AuthLoginModal.vue'
import { largeText, toggleText } from '../../store/text-mode'
import PageTopInset from '../../components/PageTopInset.vue'
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useCommunity } from '../../store/community'
import { hasResidentToken } from '../../../api/http'
import { promptLogin } from '../../store/auth-prompt'
import { assets } from '../../data/assets'
import ServiceCard from '../../components/ServiceCard.vue'
import Modal from '../../components/Modal.vue'

const { state, services, bannerArticles, claimDailyCheckIn, checkedInToday, ready, loadError, refreshCommunity, isLoggedIn } = useCommunity()
onShow(() => { void refreshCommunity() })
const banners = computed(() => bannerArticles.value)
const bannerIndex = ref(0)
const banner = computed(() => banners.value[bannerIndex.value] || bannerArticles.value[0])
const checkinOpen = ref(false)
const helpOpen = ref(false)
const flash = ref('')

let timer: any = null
onMounted(() => {
  timer = setInterval(() => { if (banners.value.length > 1) bannerIndex.value = (bannerIndex.value + 1) % banners.value.length }, 4500)
})
onUnmounted(() => { if (timer) clearInterval(timer) })
watch([ready, checkedInToday, () => state.pointsEnabled, isLoggedIn], ([isReady, checked, enabled, loggedIn]) => {
  checkinOpen.value = Boolean(isReady && loggedIn && enabled && !checked)
}, { immediate: true })
function setBanner(i: number) { bannerIndex.value = i }
async function signIn() {
  const r = await claimDailyCheckIn()
  checkinOpen.value = false
  if (r.needLogin) return
  flash.value = r.message
  setTimeout(() => { flash.value = '' }, 2500)
}
function go(url: string) { uni.navigateTo({ url }) }
function requireLogin(action: () => void, reason: string) {
  if (hasResidentToken()) {
    action()
    return
  }
  void promptLogin({ reason, onSuccess: action })
}
function openPoints() {
  requireLogin(() => go('/pages/sub/points'), '登录后可查看您的社区积分和收支明细')
}
function openQuickLink(link: any) {
  const action = () => link.tab ? goTab(link.url) : go(link.url)
  if (link.id === 'feedback') {
    requireLogin(action, '登录后可提交意见并查看社区回复')
    return
  }
  action()
}
function goTab(url: string) { uni.switchTab({ url }) }

const allQuickLinks = [
  { id: 'care', label: '乐龄服务', icon: 'heart-fill', tone: 'mint', url: '/pages/care/care', tab: true },
  { id: 'neighborhood', label: '邻里动态', icon: 'chat', tone: 'sky', url: '/pages/neighborhood/neighborhood', tab: true },
  { id: 'activities', label: '社区活动', icon: 'calendar', tone: 'teal', url: '/pages/sub/activities' },
  { id: 'volunteer', label: '志愿服务', icon: 'man-add', tone: 'mint', url: '/pages/sub/volunteer' },
  { id: 'exchange', label: '积分通兑', icon: 'coupon', tone: 'sky', url: '/pages/exchange/exchange', tab: true },
  { id: 'feedback', label: '意见反馈', icon: 'edit-pen', tone: 'teal', url: '/pages/sub/feedback-submit' },
]
const quickLinks = computed(() => allQuickLinks.filter(link => !(state.hiddenHomeEntries ?? []).includes(link.id)))
function openBanner() { if (banner.value) go(`/pages/sub/banner-detail?id=${encodeURIComponent(banner.value.id)}`) }
const needList = computed(() => state.needs.filter((n: any) => n.status === '待响应' || n.status === '处理中').slice(0, 2))
const postList = computed(() => state.posts.filter((p: any) => p.status === '已发布').slice(0, 2))
</script>

<template>
  <view :class="{ 'qsw-large-text': largeText }" class="home-page">
    <PageTopInset />
    <view class="community-banner">
      <view class="banner-slide" @click="openBanner">
        <image class="banner-img" :src="banner?.cover || assets.hero" mode="aspectFill" />
        <view class="banner-slide-text">
          <text class="kicker">共建清水湾</text>
          <view class="h2">{{ banner?.title || '共建清水湾' }}</view>
          <text v-if="banner" class="more">查看文章 ›</text>
        </view>
      </view>
      <view v-if="banners.length > 1" class="banner-dots">
        <view v-for="(item, i) in banners" :key="item.id" class="dot" :class="i === bannerIndex ? 'active' : ''" @click="setBanner(i)" />
      </view>
    </view>

    <view v-if="loadError" class="hint-bar" @click="refreshCommunity()">{{ loadError }} · 点击重试</view>
    <view v-if="state.notices?.length" class="hint-bar" @click="go('/pages/sub/profile-view?view=notifications')">
      <up-icon name="bell" :size="16" /> {{ state.notices[0].title }}
    </view>
    <view v-if="quickLinks.length" class="quick-links">
      <view v-for="q in quickLinks" :key="q.label" class="quick-link" @click="openQuickLink(q)">
        <view class="quick-icon" :class="q.tone"><up-icon :name="q.icon" :size="30" ></up-icon></view>
        <text class="lbl">{{ q.label }}</text>
      </view>
    </view>

    <view class="points-home-card" @click="openPoints">
      <view class="points-card-top">
        <text>我的社区积分<text class="sub">统一积分账户</text></text>
        <up-icon name="arrow-right" color="#fff" :size="20" ></up-icon>
      </view>
      <view class="points-number">{{ state.balance.toLocaleString() }}<text class="unit">积分</text><text class="detail">查看明细 ›</text></view>
      <view class="points-card-footer"><text>全社区通用</text><text>每一份付出，都值得被看见</text></view>
    </view>

    <view class="section-head"><view class="h2">身边的志愿服务</view><text class="link" @click="go('/pages/sub/volunteer')">查看全部 ›</text></view>
    <ServiceCard v-for="s in services.slice(0, 2)" :key="s.id" :service="s" />
    <view class="earn-hint"><up-icon name="integral" :size="14" ></up-icon> 参与志愿服务，经确认后获得相应积分</view>

    <view class="section-head"><view class="h2">邻里互助需求</view><text class="link" @click="goTab('/pages/care/care')">去帮忙 ›</text></view>
    <view v-for="need in needList" :key="need.id" class="home-need" @click="goTab('/pages/care/care')">
      <text class="tag" :class="need.category === '家电维修' ? 'tag-orange' : 'tag-green'">{{ need.category }}</text>
      <view class="grow">
        <view class="h3">{{ need.title }}</view>
        <view class="muted">{{ need.expectTime }}</view>
      </view>
      <text class="points-badge">+{{ need.points }}</text>
    </view>

    <view class="section-head"><view class="h2">邻里新鲜事</view><text class="link" @click="goTab('/pages/neighborhood/neighborhood')">查看全部 ›</text></view>
    <view v-for="post in postList" :key="post.id" class="home-post" @click="goTab('/pages/neighborhood/neighborhood')">
      <view class="avatar">{{ post.author.slice(0, 1) }}</view>
      <view class="grow">
        <text class="strong">{{ post.author }}</text>
        <view class="small">{{ post.content }}</view>
        <view class="muted">{{ post.likes }} 赞 · {{ post.comments.filter((c: any) => c.status === '已发布').length }} 评论</view>
      </view>
    </view>

    <view class="text-mode-toggle" role="button" aria-label="切换大字版" @click="toggleText"><up-icon name="setting" :size="20" ></up-icon><text>{{ largeText ? '标准版' : '大字版' }}</text></view>

    <Modal :open="checkinOpen" title="每日签到" @close="checkinOpen = false">
      <view style="text-align:center;padding:20rpx 0 10rpx">
        <up-icon name="calendar" color="#168773" :size="48" />
        <view class="h2" style="margin-top:12rpx">每日签到</view>
        <view class="muted" style="margin:12rpx 0 24rpx">每天登录清水湾，都能领一份积分奖励</view>
        <view style="display:inline-flex;align-items:center;gap:8rpx;background:#e6f5ef;color:#168773;padding:14rpx 30rpx;border-radius:12rpx;font-weight:700">+5 积分</view>
        <view class="primary-button full" style="margin-top:32rpx" @click="signIn">立即签到领积分</view>
      </view>
    </Modal>

    <Modal :open="helpOpen" title="关于清水湾社区" @close="helpOpen = false">
      <view class="notice">清水湾社区，让邻里相伴、共建美好家园。</view>
      <view class="body-copy" style="margin-top:20rpx">在这里报名志愿服务、参与乐龄服务、记录邻里动态，用积分兑换社区权益，一起把社区建设得更好。</view>
      <view class="body-copy" style="margin-top:12rpx">使用指引：志愿服务报名 → 服务完成确认 → 积分查询 → 权益兑换 → 意见反馈。</view>
      <view class="primary-button full" style="margin-top:28rpx" @click="helpOpen = false">我知道了</view>
    </Modal>

    <view v-if="flash" class="flash">{{ flash }}</view>
  </view>
    <AuthLoginModal />
</template>

<style scoped>
.grow { flex: 1; min-width: 0; }
.text-mode-toggle { position: fixed; right: 24rpx; bottom: 180rpx; display: flex; align-items: center; gap: 8rpx; padding: 16rpx 22rpx; background: #fff; border-radius: 999rpx; box-shadow: 0 6rpx 20rpx rgba(0,0,0,0.12); font-size: calc(24rpx * var(--qsw-text-scale, 1)); z-index: 20; }
.home-page { padding-bottom: 110rpx; }
.section-head { margin-left: 28rpx; margin-right: 28rpx; }
.flash { position: fixed; left: 50%; bottom: 270rpx; transform: translateX(-50%); background: rgba(20,60,48,0.92); color: #fff; padding: 16rpx 30rpx; border-radius: 12rpx; font-size: calc(25rpx * var(--qsw-text-scale, 1)); z-index: 200; }
</style>
