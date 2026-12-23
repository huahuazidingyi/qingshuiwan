<script setup lang="ts">
import AuthLoginModal from '../../components/AuthLoginModal.vue'
import { largeText } from '../../store/text-mode'
import PageTopInset from '../../components/PageTopInset.vue'
import { onShow } from '@dcloudio/uni-app'
import { ref, computed } from 'vue'
import { useCommunity } from '../../store/community'
import { hasResidentToken } from '../../../api/http'
import { promptLogin } from '../../store/auth-prompt'
import PageHeader from '../../components/PageHeader.vue'
import RewardCard from '../../components/RewardCard.vue'

const { state, rewards } = useCommunity()
onShow(() => { uni.$emit('qsw:community-refresh') })
const filters = ['全部', '合作商家', '公共活动', '公共服务']
const filter = ref('全部')
const filtered = computed(() => rewards.value.filter((r: any) => filter.value === '全部' || r.category === filter.value))
function goPoints() {
  if (!hasResidentToken()) {
    void promptLogin({ reason: '登录后可查看您的社区积分和收支明细', onSuccess: () => uni.navigateTo({ url: '/pages/sub/points' }) })
    return
  }
  uni.navigateTo({ url: '/pages/sub/points' })
}
</script>

<template>
  <view :class="{ 'qsw-large-text': largeText }" class="page-pad">
    <PageTopInset />
    <view class="exchange-head">
      <PageHeader title="积分通兑" subtitle="让每一份善意，兑换身边的美好" />
      <view class="exchange-balance" @click="goPoints">
        <text class="strong">{{ state.balance }}</text>
        <text class="unit">积分</text>
        <up-icon name="arrow-right" :size="16" ></up-icon>
      </view>
    </view>

    <view v-if="state.pointsEnabled === false" class="result-caption">积分兑换已暂停，仍可浏览权益和查看积分余额。</view>

    <view class="tabs">
      <view v-for="l in filters" :key="l" class="tab" :class="filter === l ? 'active' : ''" @click="filter = l">{{ l }}</view>
    </view>

    <view class="result-caption">为您精选 <text class="strong">{{ filtered.length }}</text> 项社区权益</view>

    <view class="reward-grid">
      <RewardCard v-for="r in filtered" :key="r.id" :reward="r" />
    </view>

    <view v-if="!filtered.length" class="empty-state">
      <view class="ic"><up-icon name="coupon" :size="40" /></view>
      <view class="h3">没有找到相关项目</view>
      <view class="muted">试试其他关键词或选择“全部”。</view>
    </view>
  </view>
    <AuthLoginModal />
</template>

<style scoped>
.exchange-head { display: flex; align-items: center; justify-content: space-between; padding-right: 8rpx; }
.exchange-head :deep(.page-heading) { padding-left: 0; }
.exchange-balance { display: inline-flex; align-items: center; gap: 6rpx; background: #e6f5ef; color: #168773; padding: 12rpx 20rpx; border-radius: 999rpx; font-size: calc(25rpx * var(--qsw-text-scale, 1)); }
.exchange-balance .strong { font-size: calc(32rpx * var(--qsw-text-scale, 1)); font-weight: 750; }
.exchange-balance .unit { font-size: calc(22rpx * var(--qsw-text-scale, 1)); }
.exchange-tabs { margin-top: 8rpx; }
.result-caption { color: #81918d; font-size: calc(24rpx * var(--qsw-text-scale, 1)); margin: 8rpx 4rpx 20rpx; }
.result-caption .strong { color: #168773; font-weight: 700; }
.reward-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18rpx; }
.reward-grid :deep(.reward-card) { height: 100%; }
</style>


