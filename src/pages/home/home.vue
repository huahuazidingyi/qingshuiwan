<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useCommunity } from '../../store/community'
import { assets } from '../../data/assets'
import Icon from '../../components/Icon.vue'
import ServiceCard from '../../components/ServiceCard.vue'
import Modal from '../../components/Modal.vue'

const { state, services, bannerArticles, claimDailyCheckIn, hasCheckedInToday } = useCommunity()
const banners = computed(() => bannerArticles.value)
const bannerIndex = ref(0)
const banner = computed(() => banners.value[bannerIndex.value] || bannerArticles.value[0])
const checkinOpen = ref(false)
const helpOpen = ref(false)
const largeText = ref(false)
const flash = ref('')

let timer: any = null
onMounted(() => {
  try { const v = uni.getStorageSync('qswpoints.text-mode.v1'); largeText.value = v === 'large' } catch {}
  if (!hasCheckedInToday()) checkinOpen.value = true
  if (banners.value.length > 1) {
    timer = setInterval(() => { bannerIndex.value = (bannerIndex.value + 1) % banners.value.length }, 4500)
  }
})
onUnmounted(() => { if (timer) clearInterval(timer) })
function setBanner(i: number) { bannerIndex.value = i }
function toggleText() {
  largeText.value = !largeText.value
  try { uni.setStorageSync('qswpoints.text-mode.v1', largeText.value ? 'large' : 'normal') } catch {}
}
function signIn() {
  const r = claimDailyCheckIn()
  flash.value = r.message
  checkinOpen.value = false
  setTimeout(() => { flash.value = '' }, 2500)
}
function go(url: string) { uni.navigateTo({ url }) }
function goTab(url: string) { uni.switchTab({ url }) }

const quickLinks = [
  { label: '乐龄服务', icon: 'heartHandshake', tone: 'mint', url: '/pages/care/care', tab: true },
  { label: '邻里动态', icon: 'messageCircle', tone: 'sky', url: '/pages/neighborhood/neighborhood', tab: true },
  { label: '社区活动', icon: 'calendar', tone: 'teal', url: '/pages/sub/activities' },
  { label: '志愿服务', icon: 'handHeart', tone: 'mint', url: '/pages/sub/volunteer' },
  { label: '积分通兑', icon: 'gift', tone: 'sky', url: '/pages/exchange/exchange', tab: true },
  { label: '意见反馈', icon: 'mailbox', tone: 'teal', url: '/pages/sub/feedback-submit' },
]
const needList = computed(() => state.needs.filter((n: any) => n.status === '待响应' || n.status === '处理中').slice(0, 2))
const postList = computed(() => state.posts.filter((p: any) => p.status === '已发布').slice(0, 2))
</script>

<template>
  <view class="home-page" :class="largeText ? 'text-large' : ''">
    <view class="community-banner">
      <view class="banner-slide" @click="go(`/pages/sub/banner-detail?id=${banner.id}`)">
        <image class="banner-img" :src="banner.cover || assets.hero" mode="aspectFill" />
        <view class="banner-slide-text">
          <text class="kicker">🌿 共建清水湾</text>
          <view class="h2">{{ banner.title || '共建清水湾' }}</view>
          <text class="more">查看文章 ›</text>
        </view>
      </view>
      <view v-if="banners.length > 1" class="banner-dots">
        <view v-for="(item, i) in banners" :key="item.id" class="dot" :class="i === bannerIndex ? 'active' : ''" @click="setBanner(i)" />
      </view>
    </view>

    <view class="quick-links">
      <view v-for="q in quickLinks" :key="q.label" class="quick-link" @click="q.tab ? goTab(q.url) : go(q.url)">
        <view class="quick-icon" :class="q.tone"><Icon :name="q.icon" :size="30" /></view>
        <text class="lbl">{{ q.label }}</text>
      </view>
    </view>

    <view class="points-home-card" @click="go('/pages/sub/points')">
      <view class="points-card-top">
        <text>我的社区积分<text class="sub">统一积分账户</text></text>
        <Icon name="arrowUpRight" :size="22" />
      </view>
      <view class="points-number">{{ state.balance.toLocaleString() }}<text class="unit">积分</text><text class="detail">查看明细 ›</text></view>
      <view class="points-card-footer"><text>✅ 全社区通用</text><text>每一份付出，都值得被看见</text></view>
    </view>

    <view class="section-head"><view class="h2">身边的志愿服务</view><text class="link" @click="go('/pages/sub/volunteer')">查看全部 ›</text></view>
    <ServiceCard v-for="s in services.slice(0, 2)" :key="s.id" :service="s" />
    <view class="earn-hint"><Icon name="leaf" :size="14" /> 参与志愿服务，经确认后获得相应积分</view>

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

    <view class="text-mode-toggle" @click="toggleText"><Icon name="large" :size="20" /><text>{{ largeText ? '标准版' : '大字版' }}</text></view>

    <Modal :open="checkinOpen" title="每日签到" @close="checkinOpen = false">
      <view style="text-align:center;padding:20rpx 0 10rpx">
        <view style="font-size:96rpx">✨</view>
        <view class="h2" style="margin-top:12rpx">每日签到</view>
        <view class="muted" style="margin:12rpx 0 24rpx">每天登录清水湾，都能领一份积分奖励</view>
        <view style="display:inline-flex;align-items:center;gap:8rpx;background:#e6f5ef;color:#168773;padding:14rpx 30rpx;border-radius:12rpx;font-weight:700">🪙 +5 积分</view>
        <view class="primary-button full" style="margin-top:32rpx" @click="signIn">立即签到领积分</view>
      </view>
    </Modal>

    <Modal :open="helpOpen" title="关于清水湾社区" @close="helpOpen = false">
      <view class="notice">🛡️ 清水湾社区，让邻里相伴、共建美好家园。</view>
      <view class="body-copy" style="margin-top:20rpx">在这里报名志愿服务、参与乐龄服务、记录邻里动态，用积分兑换社区权益，一起把社区建设得更好。</view>
      <view class="body-copy" style="margin-top:12rpx">使用指引：志愿服务报名 → 服务完成确认 → 积分查询 → 权益兑换 → 意见反馈。</view>
      <view class="primary-button full" style="margin-top:28rpx" @click="helpOpen = false">我知道了</view>
    </Modal>

    <view v-if="flash" class="flash">{{ flash }}</view>
  </view>
</template>

<style scoped>
.grow { flex: 1; min-width: 0; }
.text-mode-toggle { position: fixed; right: 24rpx; bottom: 180rpx; display: flex; align-items: center; gap: 8rpx; padding: 16rpx 22rpx; background: #fff; border-radius: 999rpx; box-shadow: 0 6rpx 20rpx rgba(0,0,0,0.12); font-size: 24rpx; z-index: 20; }
.home-page.text-large { font-size: 32rpx; }
.flash { position: fixed; left: 50%; top: 120rpx; transform: translateX(-50%); background: rgba(20,60,48,0.92); color: #fff; padding: 16rpx 30rpx; border-radius: 12rpx; font-size: 25rpx; z-index: 200; }
</style>
