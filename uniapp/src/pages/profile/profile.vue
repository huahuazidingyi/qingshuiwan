<script setup lang="ts">
import AuthLoginModal from '../../components/AuthLoginModal.vue'
import { largeText } from '../../store/text-mode'
import PageTopInset from '../../components/PageTopInset.vue'
import { useCommunity } from '../../store/community'
import { hasResidentToken } from '../../../api/http'
import { promptLogin } from '../../store/auth-prompt'
const { state, isLoggedIn } = useCommunity()
const completedServices = () => state.serviceRecords.filter((r: any) => r.status === 'completed').length

function requireLogin(action: () => void, reason: string) {
  if (hasResidentToken()) {
    action()
    return
  }
  void promptLogin({ reason, onSuccess: action })
}
function goSub(view: string) { uni.navigateTo({ url: `/pages/sub/profile-view?view=${view}` }) }
function goPoints() {
  requireLogin(() => uni.navigateTo({ url: '/pages/sub/points' }), '登录后可查看您的社区积分账户')
}
function goProfileDetail() {
  requireLogin(() => uni.navigateTo({ url: '/pages/sub/profile-detail' }), '登录后可修改微信头像、昵称并查看绑定手机号')
}
function goServices() {
  requireLogin(() => goSub('services'), '登录后可查看您的志愿服务记录')
}
function goOrders() {
  requireLogin(() => goSub('orders'), '登录后可查看您的兑换权益和凭证')
}

const menus = [
  { view: 'notifications', label: '社区通知', desc: '查看社区发布的公告', icon: 'bell', tone: 'sky' },
  { view: 'points', label: '我的积分账户', desc: '统一账户，查看收支明细', icon: 'gift', tone: 'mint' },
  { view: 'orders', label: '我的兑换凭证', desc: '查看权益与兑换码', icon: 'coupon', tone: 'sky' },
  { view: 'services', label: '我的志愿服务', desc: '查看已报名与完成记录', icon: 'heart', tone: 'mint' },
  { view: 'feedback', label: '我的意见反馈', desc: '查看我提交的意见与社区回复', icon: 'email', tone: 'sky' },
  { view: 'my-needs', label: '我的服务需求', desc: '查看我发布的需求与处理状态', icon: 'file-text', tone: 'sky' },
  { view: 'my-posts', label: '我的邻里动态', desc: '查看我发布的动态与评论', icon: 'chat', tone: 'mint' },
]
function openMenu(view: string) {
  if (view === 'notifications') {
    goSub(view)
    return
  }
  if (view === 'points') {
    goPoints()
    return
  }
  requireLogin(() => goSub(view), '登录后可查看您的个人社区数据')
}
</script>

<template>
  <view :class="{ 'qsw-large-text': largeText }" class="page-pad">
    <PageTopInset />
    <view class="profile-card" @click="goProfileDetail">
      <image v-if="state.resident?.avatarUrl" class="avatar" :src="state.resident.avatarUrl" mode="aspectFill" />
      <view v-else class="avatar"><text class="avatar-mark">清</text></view>
      <view class="profile-copy">
        <view class="h1">{{ state.resident?.nickname || "微信登录 / 完善个人资料" }}</view>
        <view class="muted">{{ isLoggedIn ? '清水湾社区 · 点击修改头像与昵称' : '授权手机号，绑定社区身份' }}</view>
      </view>
      <up-icon class="profile-arrow" name="arrow-right" :size="20" ></up-icon>
    </view>

    <view class="profile-stats">
      <view class="stat" @click="goPoints"><text class="num">{{ state.balance }}</text><text class="lbl">可用积分</text></view>
      <view class="stat" @click="goServices"><text class="num">{{ completedServices() }}</text><text class="lbl">已完成服务</text></view>
      <view class="stat" @click="goOrders"><text class="num">{{ state.orders.length }}</text><text class="lbl">兑换权益</text></view>
    </view>

    <view class="profile-menu">
      <view v-for="m in menus" :key="m.view" class="menu-item" @click="openMenu(m.view)">
        <view class="menu-icon" :class="m.tone"><up-icon :name="m.icon" :size="20" ></up-icon></view>
        <view class="menu-text">
          <view class="strong">{{ m.label }}</view>
          <view class="muted">{{ m.desc }}</view>
        </view>
        <up-icon name="arrow-right" :size="18" ></up-icon>
      </view>
    </view>
    <AuthLoginModal />
  </view>
</template>

<style scoped>
.profile-card { display: flex; align-items: center; gap: 24rpx; background: linear-gradient(135deg, #168773, #0f6e5c); color: #fff; border-radius: 26rpx; padding: 34rpx 30rpx; }
.profile-card .avatar { width: 110rpx; height: 110rpx; border-radius: 50%; background: rgba(255,255,255,0.88); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.profile-card .avatar-mark { color: #0f6e5c; font-size: 46rpx; font-weight: 750; line-height: 1; }
.profile-card .profile-copy { flex: 1; min-width: 0; }
.profile-card .profile-arrow { flex-shrink: 0; color: rgba(255,255,255,0.86); }
.profile-card .h1 { color: #fff; }
.profile-card .muted { color: rgba(255,255,255,0.82); }
.resident-badge { display: inline-flex; align-items: center; gap: 6rpx; margin-top: 12rpx; background: rgba(255,255,255,0.2); padding: 6rpx 18rpx; border-radius: 999rpx; font-size: calc(22rpx * var(--qsw-text-scale, 1)); }
.profile-stats { display: grid; grid-template-columns: repeat(3, 1fr); background: #fff; border-radius: 20rpx; margin-top: 20rpx; padding: 24rpx 0; box-shadow: 0 4rpx 18rpx rgba(37,60,57,0.05); }
.profile-stats .stat { display: flex; flex-direction: column; align-items: center; gap: 6rpx; }
.profile-stats .num { font-size: calc(38rpx * var(--qsw-text-scale, 1)); font-weight: 750; color: #168773; }
.profile-stats .lbl { font-size: calc(23rpx * var(--qsw-text-scale, 1)); color: #81918d; }
.profile-menu { background: #fff; border-radius: 22rpx; margin-top: 20rpx; box-shadow: 0 4rpx 18rpx rgba(37,60,57,0.05); overflow: hidden; }
.menu-item { display: flex; align-items: center; gap: 20rpx; padding: 26rpx 24rpx; border-bottom: 1rpx solid #f0f4f2; }
.menu-item:last-child { border-bottom: 0; }
.menu-icon { width: 72rpx; height: 72rpx; border-radius: 20rpx; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.menu-icon.mint { background: #e6f5ef; color: #168773; }
.menu-icon.sky { background: #e8f1f8; color: #347fab; }
.menu-text { flex: 1; }
.menu-text .muted { font-size: calc(23rpx * var(--qsw-text-scale, 1)); margin-top: 4rpx; }
</style>
