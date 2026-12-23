<script setup lang="ts">
import AuthLoginModal from '../../components/AuthLoginModal.vue'
import { largeText } from '../../store/text-mode'
import { onShow } from '@dcloudio/uni-app'
import { ref, computed } from 'vue'
import { useCommunity } from '../../store/community'
import { hasResidentToken } from '../../../api/http'
import { promptLogin } from '../../store/auth-prompt'

const TABS = ['全部', '获得积分', '使用积分'] as const
type FilterTab = (typeof TABS)[number]

const { state, refreshCommunity } = useCommunity()
onShow(() => {
  if (!hasResidentToken()) {
    void promptLogin({
      reason: '登录后可查看您的社区积分和收支明细',
      onSuccess: () => refreshCommunity(),
    })
    return
  }
  void refreshCommunity()
})
const filter = ref<FilterTab>('全部')

const rows = computed<any[]>(() =>
  [...state.transactions]
    .reverse()
    .sort((a, b) => b.date.localeCompare(a.date))
    .filter(
      t =>
        filter.value === '全部' ||
        (filter.value === '获得积分' ? t.amount > 0 : t.amount < 0)
    )
)
</script>

<template>
  <view :class="{ 'qsw-large-text': largeText }" class="page-pad points-page">
    <view class="account-card">
      <text class="account-label">可用积分</text>
      <view class="account-balance">
        {{ state.balance.toLocaleString() }}<text class="account-unit">积分</text>
      </view>
      <view class="account-stats">
        <view class="account-stat">
          <text>累计获得</text>
          <text class="account-stat-value">{{ state.totalEarned }}</text>
        </view>
        <view class="account-divider" />
        <view class="account-stat">
          <text>累计使用</text>
          <text class="account-stat-value">{{ state.totalSpent }}</text>
        </view>
      </view>
    </view>

    <view class="section-head">
      <view class="h2">积分明细</view>
      <text class="muted">全部时间</text>
    </view>

    <view class="tabs">
      <view
        v-for="label in TABS"
        :key="label"
        class="tab"
        :class="filter === label ? 'active' : ''"
        @click="filter = label"
      >
        {{ label }}
      </view>
    </view>

    <view class="transaction-list">
      <view v-for="t in rows" :key="t.id" class="transaction-row">
        <view class="transaction-icon" :class="t.amount < 0 ? 'spend' : ''">
          <view :class="t.amount > 0 ? 'arrow-earn' : ''">
            <up-icon name="arrow-upward" :size="20" ></up-icon>
          </view>
        </view>
        <view class="transaction-info">
          <view class="transaction-title">{{ t.title }}</view>
          <view class="transaction-date">{{ t.date }}</view>
        </view>
        <text class="transaction-amount" :class="t.amount > 0 ? 'earned' : ''">
          {{ t.amount > 0 ? '+' : '' }}{{ t.amount }}
        </text>
      </view>

      <view v-if="rows.length === 0" class="empty-state">
        <text>暂无此类积分记录</text>
      </view>
    </view>

    <view class="rules-card">
      <view class="rules-title">积分如何获得与使用？</view>
      <view class="rules-text">
        报名志愿服务并完成活动，经社区确认后获得积分。兑换商家权益、公共活动名额或公共服务时扣除相应积分。
      </view>
    </view>
  </view>
    <AuthLoginModal />
</template>

<style scoped>
.points-page { padding: 28rpx 28rpx 60rpx; }

.account-card {
  background: #168773;
  color: #fff;
  border-radius: 32rpx;
  padding: 44rpx;
  text-align: center;
  position: relative;
  overflow: hidden;
}
.account-label { font-size: calc(30rpx * var(--qsw-text-scale, 1)); color: #c3e2d5; }
.account-balance {
  display: block;
  font-size: calc(112rpx * var(--qsw-text-scale, 1));
  font-family: Arial, sans-serif;
  font-weight: 500;
  line-height: 1.2;
  padding: 32rpx 0 46rpx;
}
.account-unit { font-size: calc(28rpx * var(--qsw-text-scale, 1)); color: #b9dacb; margin-left: 14rpx; }
.account-stats {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 94rpx;
  border-top: 1rpx solid rgba(255, 255, 255, 0.15);
  padding-top: 36rpx;
}
.account-stat { font-size: calc(24rpx * var(--qsw-text-scale, 1)); color: #b5d9c8; text-align: center; }
.account-stat-value {
  display: block;
  font-size: calc(42rpx * var(--qsw-text-scale, 1));
  color: #e5f7ef;
  margin-top: 16rpx;
  font-family: Arial, sans-serif;
  font-weight: 500;
}
.account-divider { height: 56rpx; width: 1rpx; background: rgba(255, 255, 255, 0.15); }

.transaction-row {
  display: flex;
  gap: 22rpx;
  align-items: center;
  padding: 34rpx 4rpx;
  border-bottom: 1rpx solid #e8eeea;
}
.transaction-icon {
  height: 70rpx;
  width: 70rpx;
  border-radius: 22rpx;
  background: #e7f1e8;
  color: #69a178;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.transaction-icon.spend { background: #eef1f8; color: #7c96b1; }
.arrow-earn { display: inline-flex; transform: rotate(180deg); }
.transaction-info { flex: 1; min-width: 0; }
.transaction-title { font-size: calc(28rpx * var(--qsw-text-scale, 1)); color: #587260; font-weight: 500; }
.transaction-date { font-size: calc(22rpx * var(--qsw-text-scale, 1)); color: #a2b1a5; margin-top: 12rpx; }
.transaction-amount {
  margin-left: auto;
  font-family: Arial, sans-serif;
  font-size: calc(40rpx * var(--qsw-text-scale, 1));
  font-weight: 500;
  color: #73867c;
  flex-shrink: 0;
}
.transaction-amount.earned { color: #58a47d; }

.empty-state { padding: 50rpx 20rpx; font-size: calc(26rpx * var(--qsw-text-scale, 1)); }

.rules-card {
  background: #edf3ee;
  border-radius: 22rpx;
  padding: 32rpx;
  margin: 46rpx 0 0;
}
.rules-title { font-size: calc(28rpx * var(--qsw-text-scale, 1)); font-weight: 600; color: #6c8b74; }
.rules-text { font-size: calc(24rpx * var(--qsw-text-scale, 1)); line-height: 1.9; color: #95a697; margin-top: 18rpx; }
</style>



