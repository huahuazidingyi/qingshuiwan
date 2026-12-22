<script setup lang="ts">
import { ref, computed } from 'vue'
import { useCommunity } from '../../store/community'
import PageHeader from '../../components/PageHeader.vue'
import RewardCard from '../../components/RewardCard.vue'
import Icon from '../../components/Icon.vue'

const { state, rewards } = useCommunity()
const filters = ['全部', '合作商家', '公共活动', '公共服务']
const filter = ref('全部')
const filtered = computed(() => rewards.value.filter((r: any) => filter.value === '全部' || r.category === filter.value))
function goPoints() { uni.navigateTo({ url: '/pages/sub/points' }) }
</script>

<template>
  <view class="page-pad">
    <view class="exchange-head">
      <PageHeader title="积分通兑" subtitle="让每一份善意，兑换身边的美好" />
      <view class="exchange-balance" @click="goPoints">
        <text class="strong">{{ state.balance }}</text>
        <text class="unit">积分</text>
        <Icon name="chevron" :size="16" />
      </view>
    </view>

    <view class="tabs">
      <view v-for="l in filters" :key="l" class="tab" :class="filter === l ? 'active' : ''" @click="filter = l">{{ l }}</view>
    </view>

    <view class="result-caption">为您精选 <text class="strong">{{ filtered.length }}</text> 项社区权益</view>

    <view class="reward-grid">
      <RewardCard v-for="r in filtered" :key="r.id" :reward="r" />
    </view>

    <view v-if="!filtered.length" class="empty-state">
      <view class="ic">🎁</view>
      <view class="h3">没有找到相关项目</view>
      <view class="muted">试试其他关键词或选择“全部”。</view>
    </view>
  </view>
</template>

<style scoped>
.exchange-head { display: flex; align-items: center; justify-content: space-between; padding-right: 8rpx; }
.exchange-head :deep(.page-heading) { padding-left: 0; }
.exchange-balance { display: inline-flex; align-items: center; gap: 6rpx; background: #e6f5ef; color: #168773; padding: 12rpx 20rpx; border-radius: 999rpx; font-size: 25rpx; }
.exchange-balance .strong { font-size: 32rpx; font-weight: 750; }
.exchange-balance .unit { font-size: 22rpx; }
.exchange-tabs { margin-top: 8rpx; }
.result-caption { color: #81918d; font-size: 24rpx; margin: 8rpx 4rpx 20rpx; }
.result-caption .strong { color: #168773; font-weight: 700; }
.reward-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18rpx; }
.reward-grid :deep(.reward-card) { height: 100%; }
</style>
