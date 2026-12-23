<script setup lang="ts">
import AuthLoginModal from '../../components/AuthLoginModal.vue'
import { largeText } from '../../store/text-mode'
import PageTopInset from '../../components/PageTopInset.vue'
import { ref, computed } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { useCommunity } from '../../store/community'
import { hasResidentToken } from '../../../api/http'
import { promptLogin } from '../../store/auth-prompt'
import PageHeader from '../../components/PageHeader.vue'
import ServiceCard from '../../components/ServiceCard.vue'

const VIEW_TITLES: Record<string, string> = {
  services: '志愿记录',
  orders: '兑换记录',
  feedback: '我的意见反馈',
  'my-needs': '我的服务需求',
  'my-posts': '我的邻里动态',
  notifications: '社区通知',
}

type OrderFilter = '全部' | '已使用' | '未使用' | '已取消'
const ORDER_FILTERS: OrderFilter[] = ['全部', '已使用', '未使用', '已取消']

const { state, services, rewards, refreshCommunity } = useCommunity()
onShow(() => {
  if (!view.value) return
  if (!hasResidentToken() && view.value !== 'notifications') {
    void promptLogin({
      reason: '登录后可查看您的个人社区数据',
      onSuccess: () => refreshCommunity(),
    })
    return
  }
  void refreshCommunity()
})

const view = ref('')
const orderFilter = ref<OrderFilter>('全部')

onLoad((option: any) => {
  const raw = option?.view ? String(option.view) : ''
  let v = raw
  try {
    v = raw ? decodeURIComponent(raw) : ''
  } catch {
    v = raw
  }
  if (VIEW_TITLES[v]) {
    view.value = v
  } else {
    view.value = ''
    uni.switchTab({ url: '/pages/profile/profile' })
  }
})

const headerTitle = computed(() => VIEW_TITLES[view.value] || '我的')

/* ---------- 我的志愿服务 ---------- */
const serviceRows = computed<any[]>(() =>
  state.serviceRecords
    .map((record: any) => ({
      record,
      service: services.value.find((s: any) => s.id === record.serviceId),
    }))
    .filter((row: any) => row.service)
)

/* ---------- 我的兑换凭证 ---------- */
const filteredOrders = computed<any[]>(() =>
  state.orders.filter((order: any) => {
    if (orderFilter.value === '已使用') return order.status === 'used'
    if (orderFilter.value === '已取消') return order.status === 'cancelled'
    if (orderFilter.value === '未使用') return order.status === 'unused'
    return true
  })
)
const orderRows = computed<any[]>(() =>
  filteredOrders.value
    .map((order: any) => ({
      order,
      reward: rewards.value.find((r: any) => r.id === order.rewardId),
    }))
)
function rewardIcon(id: string): string {
  const map: Record<string, string> = {
    coffee: 'gift',
    craft: 'gift-fill',
    haircut: 'cut',
    vegetable: 'bag',
    reading: 'bookmark',
    health: 'heart',
  }
  return map[id] || 'gift'
}

/* ---------- 我的意见反馈 ---------- */
const myFeedbacks = computed<any[]>(() => state.feedbacks.filter((f: any) => f.residentId === state.residentId))

/* ---------- 我的服务需求 ---------- */
const myNeeds = computed<any[]>(() => state.needs.filter((n: any) => n.requesterId === state.residentId))

/* ---------- 我的邻里动态 ---------- */
const myPosts = computed<any[]>(() => state.posts.filter((p: any) => p.authorId === state.residentId))

/* ---------- 跳转 ---------- */
function goVolunteer() {
  uni.navigateTo({ url: '/pages/sub/volunteer' })
}
function goExchange() {
  uni.switchTab({ url: '/pages/exchange/exchange' })
}
function goFeedbackSubmit() {
  uni.navigateTo({ url: '/pages/sub/feedback-submit' })
}
function goFeedbackDetail(id: string) {
  uni.navigateTo({ url: `/pages/sub/feedback-detail?id=${encodeURIComponent(id)}` })
}
function goCare() {
  uni.switchTab({ url: '/pages/care/care' })
}
function goNeighborhood() {
  uni.switchTab({ url: '/pages/neighborhood/neighborhood' })
}
</script>

<template>
  <view :class="{ 'qsw-large-text': largeText }" class="profile-view-page">
    <PageTopInset />
    <PageHeader v-if="view" :title="headerTitle" :back="true" />

    <view v-if="view" class="profile-view-body">
      <!-- 我的志愿服务 -->
      <template v-if="view === 'services'">
        <view class="section-head">
          <view class="h2">我的志愿服务</view>
          <view class="muted">{{ state.serviceRecords.length }} 条记录</view>
        </view>
        <view v-for="row in serviceRows" :key="row.record.serviceId" class="record-item">
          <ServiceCard v-if="row.service" :service="row.service" />
          <view v-else class="notification-card">{{ row.record.serviceTitle }}</view>
          <view class="record-caption">
            <text>{{ row.record.status === 'completed' ? '已完成 · 已获积分' : row.record.status === 'cancelled' ? '已取消' : '待参与 · 完成后获积分' }}</text>
            <text class="record-date">{{ row.record.date }}</text>
          </view>
        </view>
        <view v-if="!state.serviceRecords.length" class="empty-state">
          <view class="ic"><up-icon name="heart" :size="44" ></up-icon></view>
          <view class="h3">还没有报名志愿服务</view>
          <view class="muted">从身边的小事开始，为社区添一份美好。</view>
          <view class="secondary-button empty-btn" @click="goVolunteer">
            <text>寻找志愿服务</text>
            <up-icon name="arrow-right" :size="15" ></up-icon>
          </view>
        </view>
      </template>

      <!-- 我的兑换凭证 -->
      <template v-else-if="view === 'orders'">
        <view class="tabs orders-tabs">
          <view
            v-for="label in ORDER_FILTERS"
            :key="label"
            class="tab"
            :class="orderFilter === label ? 'active' : ''"
            @click="orderFilter = label"
          >
            {{ label }}
          </view>
        </view>
        <view v-for="row in orderRows" :key="row.order.id" class="order-list-card">
          <view class="order-icon">
            <up-icon :name="rewardIcon(row.order.rewardId)" :size="26" ></up-icon>
          </view>
          <view class="order-body">
            <view class="order-title">{{ row.order.rewardTitle || row.reward?.title || "兑换权益" }}</view>
            <view class="order-provider">{{ row.order.rewardProvider || row.reward?.provider }}</view>
            <view class="order-small">兑换时间：{{ row.order.date }}</view>
            <view v-if="row.order.status === 'unused'" class="order-small">兑换码：{{ row.order.code }}</view>
            <view class="order-small">凭证编号：{{ row.order.id }}</view>
            <text class="tag tag-green order-tag">{{ row.order.status === 'cancelled' ? '已取消' : row.order.status === 'unused' ? '待使用' : '已使用' }} · {{ row.order.pointsSpent ?? row.reward?.points ?? "—" }}积分</text>
          </view>
        </view>
        <view v-if="!filteredOrders.length" class="empty-state">
          <view class="ic"><up-icon name="coupon" :size="40" ></up-icon></view>
          <view class="h3">暂无{{ orderFilter === '全部' ? '' : orderFilter }}兑换记录</view>
          <view class="muted">您的积分可兑换商家好礼、公共活动与社区服务。</view>
          <view class="secondary-button empty-btn" @click="goExchange">
            <text>去积分通兑</text>
            <up-icon name="arrow-right" :size="15" ></up-icon>
          </view>
        </view>
      </template>

      <!-- 我的意见反馈 -->
      <template v-else-if="view === 'feedback'">
        <view class="section-head">
          <view class="h2">我的意见反馈</view>
          <view class="muted">{{ myFeedbacks.length }} 条已提交意见</view>
        </view>
        <view
          v-for="item in myFeedbacks"
          :key="item.id"
          class="topic-card"
          @click="goFeedbackDetail(item.id)"
        >
          <view class="topic-tags">
            <text class="tag tag-blue">{{ item.category }}</text>
            <text class="tag tag-green">{{ item.status }}</text>
          </view>
          <view class="topic-title">{{ item.title }}</view>
          <view class="topic-text">{{ item.content }}</view>
          <view class="topic-footer">
            <text>{{ item.date }}</text>
            <view class="topic-more">
              <text>查看回复</text>
              <up-icon name="arrow-right" :size="14" ></up-icon>
            </view>
          </view>
        </view>
        <view v-if="!myFeedbacks.length" class="empty-state">
          <view class="ic"><up-icon name="email" :size="44" ></up-icon></view>
          <view class="h3">还没有提交意见</view>
          <view class="muted">把您的好建议投入社区意见箱。</view>
          <view class="secondary-button empty-btn" @click="goFeedbackSubmit">
            <text>我要提意见</text>
            <up-icon name="arrow-right" :size="15" ></up-icon>
          </view>
        </view>
      </template>

      <!-- 我的服务需求 -->
      <template v-else-if="view === 'my-needs'">
        <template v-if="myNeeds.length">
          <view v-for="need in myNeeds" :key="need.id" class="my-content-card card">
            <view class="my-content-head">
              <text class="tag tag-green">{{ need.category }}</text>
              <text class="status-pill is-processing">{{ need.status }}</text>
            </view>
            <view class="my-content-title">{{ need.title }}</view>
            <view class="muted my-content-desc">{{ need.description }}</view>
            <view class="my-content-foot">
              <text>发布于 {{ need.date }}</text>
              <text class="my-content-points">+{{ need.points }} 积分</text>
            </view>
          </view>
        </template>
        <view v-else class="empty-state">
          <view class="ic"><up-icon name="file-text" :size="44" ></up-icon></view>
          <view class="h3">还没有发布服务需求</view>
          <view class="muted">有需要时，可在乐龄服务页发布，邻里来搭把手。</view>
          <view class="secondary-button empty-btn" @click="goCare">
            <text>去发布需求</text>
            <up-icon name="arrow-right" :size="15" ></up-icon>
          </view>
        </view>
      </template>

      <!-- 我的邻里动态 -->
      <template v-else-if="view === 'my-posts'">
        <template v-if="myPosts.length">
          <view v-for="post in myPosts" :key="post.id" class="my-content-card card">
            <view class="my-content-head">
              <text class="tag tag-blue">邻里动态</text>
              <text class="status-pill" :class="post.status === '已发布' ? 'is-complete' : 'is-pending'">{{ post.status }}</text>
            </view>
            <view class="my-content-text">{{ post.content }}</view>
            <view class="my-content-foot">
              <text>{{ post.date }}</text>
              <text>{{ post.comments.length }} 条评论</text>
            </view>
          </view>
        </template>
        <view v-else class="empty-state">
          <view class="ic"><up-icon name="chat" :size="44" ></up-icon></view>
          <view class="h3">还没有发布邻里动态</view>
          <view class="muted">分享身边的小美好，让邻里更靠近。</view>
          <view class="secondary-button empty-btn" @click="goNeighborhood">
            <text>去发布动态</text>
            <up-icon name="arrow-right" :size="15" ></up-icon>
          </view>
        </view>
      </template>

      <!-- 社区通知 -->
      <template v-else-if="view === 'notifications'">
        <view v-if="!(state.notices || []).length" class="empty-state">暂无社区通知</view>
        <view v-for="notice in state.notices || []" :key="notice.id" class="notification-card">
          <text class="tag tag-green">{{ notice.type }}</text>
          <view class="notification-title">{{ notice.title }}</view>
          <view class="notification-text" style="white-space: pre-wrap">{{ notice.content }}</view>
          <view class="notification-small">{{ notice.date }}</view>
        </view>
      </template>
    </view>
  </view>
    <AuthLoginModal />
</template>

<style scoped>
.profile-view-page { padding: 0 0 60rpx; }
.profile-view-body { padding: 8rpx 28rpx 40rpx; }

.empty-btn { margin-top: 24rpx; }

/* ---------- 我的志愿服务 ---------- */
.record-item { margin: 0 -24rpx 16rpx; }
.record-caption {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20rpx;
  font-size: calc(22rpx * var(--qsw-text-scale, 1));
  color: #9aaf9e;
  margin: 0 30rpx;
  line-height: 1.7;
}
.record-date { font-size: calc(20rpx * var(--qsw-text-scale, 1)); }

/* ---------- 我的兑换凭证 ---------- */
.orders-tabs { margin: 8rpx 0 24rpx; }
.order-list-card {
  display: flex;
  gap: 22rpx;
  align-items: flex-start;
  border: 1rpx solid #e4ece5;
  background: #fff;
  border-radius: 24rpx;
  padding: 30rpx 24rpx;
  margin-bottom: 24rpx;
}
.order-icon {
  height: 110rpx;
  width: 110rpx;
  border-radius: 20rpx;
  background: #edf5ea;
  color: #86a689;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.order-body { flex: 1; min-width: 0; }
.order-title { font-size: calc(30rpx * var(--qsw-text-scale, 1)); font-weight: 500; color: #6a8874; }
.order-provider { font-size: calc(24rpx * var(--qsw-text-scale, 1)); color: #9dae9f; margin: 14rpx 0; }
.order-small {
  font-size: calc(22rpx * var(--qsw-text-scale, 1));
  color: #a8b7ab;
  display: block;
  margin-bottom: 10rpx;
  word-break: break-all;
}
.order-tag { display: inline-block; margin-top: 6rpx; }

/* ---------- 我的意见反馈 ---------- */
.topic-card {
  display: block;
  background: #fff;
  border: 1rpx solid #e4ece6;
  border-radius: 24rpx;
  padding: 34rpx;
  margin-bottom: 30rpx;
}
.topic-tags { display: flex; gap: 14rpx; align-items: center; }
.topic-title {
  font-size: calc(38rpx * var(--qsw-text-scale, 1));
  line-height: 1.7;
  margin: 24rpx 0 18rpx;
  font-weight: 600;
  color: #506b59;
}
.topic-text {
  font-size: calc(26rpx * var(--qsw-text-scale, 1));
  line-height: 1.9;
  color: #99a99b;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.topic-footer {
  display: flex;
  justify-content: space-between;
  gap: 16rpx;
  align-items: center;
  padding-top: 26rpx;
  margin-top: 28rpx;
  border-top: 1rpx solid #edf2ee;
  font-size: calc(24rpx * var(--qsw-text-scale, 1));
  color: #a6b5a8;
}
.topic-more {
  display: flex;
  align-items: center;
  gap: 10rpx;
  font-size: calc(26rpx * var(--qsw-text-scale, 1));
  font-weight: 500;
  color: #689b7d;
}

/* ---------- 我的服务需求 / 我的邻里动态 ---------- */
.my-content-card { padding: 28rpx 30rpx; margin-bottom: 24rpx; }
.my-content-head {
  display: flex;
  align-items: center;
  gap: 16rpx;
  margin-bottom: 20rpx;
}
.my-content-head .status-pill { margin-left: auto; }
.my-content-title {
  font-size: calc(32rpx * var(--qsw-text-scale, 1));
  color: #244238;
  margin: 0 0 14rpx;
  font-weight: 600;
}
.my-content-desc,
.my-content-text {
  font-size: calc(28rpx * var(--qsw-text-scale, 1));
  color: #7f9388;
  line-height: 1.7;
  margin: 0 0 20rpx;
}
.my-content-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: calc(25rpx * var(--qsw-text-scale, 1));
  color: #9aaca3;
}
.my-content-points { color: #168773; font-size: calc(28rpx * var(--qsw-text-scale, 1)); font-weight: 600; }

/* ---------- 社区通知 ---------- */
.notification-card {
  background: #fff;
  border: 1rpx solid #e4ece5;
  padding: 34rpx;
  border-radius: 24rpx;
  margin-bottom: 30rpx;
}
.notification-title {
  font-size: calc(34rpx * var(--qsw-text-scale, 1));
  color: #698773;
  line-height: 1.7;
  margin: 24rpx 0;
}
.notification-text {
  font-size: calc(26rpx * var(--qsw-text-scale, 1));
  line-height: 1.9;
  color: #9bad9f;
}
.notification-small {
  display: block;
  font-size: calc(22rpx * var(--qsw-text-scale, 1));
  color: #b0bfb3;
  margin-top: 34rpx;
}
</style>
