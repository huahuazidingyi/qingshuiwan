<script setup lang="ts">
import { useCommunity } from '../../store/community'
import Icon from '../../components/Icon.vue'
const { state } = useCommunity()
const completedServices = () => state.serviceRecords.filter((r: any) => r.status === 'completed').length

function goTab(url: string) { uni.switchTab({ url }) }
function goSub(view: string) { uni.navigateTo({ url: `/pages/sub/profile-view?view=${view}` }) }
function goPoints() { uni.navigateTo({ url: '/pages/sub/points' }) }

const menus = [
  { view: 'points', label: '我的积分账户', desc: '统一账户，查看收支明细', icon: 'gift', tone: 'mint' },
  { view: 'orders', label: '我的兑换凭证', desc: '查看权益与兑换码', icon: 'ticket', tone: 'sky' },
  { view: 'services', label: '我的志愿服务', desc: '查看已报名与完成记录', icon: 'heartHandshake', tone: 'mint' },
  { view: 'feedback', label: '我的意见反馈', desc: '查看我提交的意见与社区回复', icon: 'mailbox', tone: 'sky' },
  { view: 'my-needs', label: '我的服务需求', desc: '查看我发布的需求与处理状态', icon: 'handHeart', tone: 'sky' },
  { view: 'my-posts', label: '我的邻里动态', desc: '查看我发布的动态与评论', icon: 'messageCircle', tone: 'mint' },
]
function openMenu(view: string) {
  if (view === 'points') goPoints()
  else goSub(view)
}
</script>

<template>
  <view class="page-pad">
    <view class="profile-card">
      <view class="avatar"><Icon name="user" :size="40" /></view>
      <view>
        <view class="h1">林晓</view>
        <view class="muted">清水湾社区 · 已认证居民</view>
        <view class="resident-badge">🌿 社区志愿者</view>
      </view>
    </view>

    <view class="profile-stats">
      <view class="stat" @click="goPoints"><text class="num">{{ state.balance }}</text><text class="lbl">可用积分</text></view>
      <view class="stat" @click="goSub('services')"><text class="num">{{ completedServices() }}</text><text class="lbl">已完成服务</text></view>
      <view class="stat" @click="goSub('orders')"><text class="num">{{ state.orders.length }}</text><text class="lbl">兑换权益</text></view>
    </view>

    <view class="profile-menu">
      <view v-for="m in menus" :key="m.view" class="menu-item" @click="openMenu(m.view)">
        <view class="menu-icon" :class="m.tone"><Icon :name="m.icon" :size="20" /></view>
        <view class="menu-text">
          <view class="strong">{{ m.label }}</view>
          <view class="muted">{{ m.desc }}</view>
        </view>
        <Icon name="chevron" :size="18" />
      </view>
    </view>
  </view>
</template>

<style scoped>
.profile-card { display: flex; align-items: center; gap: 24rpx; background: linear-gradient(135deg, #168773, #0f6e5c); color: #fff; border-radius: 26rpx; padding: 34rpx 30rpx; }
.profile-card .avatar { width: 110rpx; height: 110rpx; border-radius: 50%; background: rgba(255,255,255,0.22); display: flex; align-items: center; justify-content: center; }
.profile-card .h1 { color: #fff; }
.profile-card .muted { color: rgba(255,255,255,0.82); }
.resident-badge { display: inline-flex; align-items: center; gap: 6rpx; margin-top: 12rpx; background: rgba(255,255,255,0.2); padding: 6rpx 18rpx; border-radius: 999rpx; font-size: 22rpx; }
.profile-stats { display: grid; grid-template-columns: repeat(3, 1fr); background: #fff; border-radius: 20rpx; margin-top: 20rpx; padding: 24rpx 0; box-shadow: 0 4rpx 18rpx rgba(37,60,57,0.05); }
.profile-stats .stat { display: flex; flex-direction: column; align-items: center; gap: 6rpx; }
.profile-stats .num { font-size: 38rpx; font-weight: 750; color: #168773; }
.profile-stats .lbl { font-size: 23rpx; color: #81918d; }
.profile-menu { background: #fff; border-radius: 22rpx; margin-top: 20rpx; box-shadow: 0 4rpx 18rpx rgba(37,60,57,0.05); overflow: hidden; }
.menu-item { display: flex; align-items: center; gap: 20rpx; padding: 26rpx 24rpx; border-bottom: 1rpx solid #f0f4f2; }
.menu-item:last-child { border-bottom: 0; }
.menu-icon { width: 72rpx; height: 72rpx; border-radius: 20rpx; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.menu-icon.mint { background: #e6f5ef; color: #168773; }
.menu-icon.sky { background: #e8f1f8; color: #347fab; }
.menu-text { flex: 1; }
.menu-text .muted { font-size: 23rpx; margin-top: 4rpx; }
</style>
