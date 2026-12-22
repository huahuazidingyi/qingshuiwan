<script setup lang="ts">
import Icon from './Icon.vue'
const props = defineProps<{ reward: any }>()
const rewardIcon = () => ({ coffee: 'coffee', craft: 'craft', haircut: 'haircut', vegetable: 'vegetable', reading: 'reading', health: 'health' } as any)[props.reward.id] || 'users'
function open() { uni.navigateTo({ url: `/pages/sub/reward-detail?id=${props.reward.id}` }) }
</script>

<template>
  <view class="reward-card" @click="open">
    <view class="reward-image" :class="reward.category === '公共服务' ? 'blue-art' : ''">
      <image v-if="reward.image" class="reward-cover" :src="reward.image" mode="aspectFill" />
      <Icon v-else :name="rewardIcon()" :size="52" />
      <text class="image-tag">{{ reward.category }}</text>
    </view>
    <view class="reward-body">
      <view class="h3">{{ reward.title }}</view>
      <view class="muted">{{ reward.provider }}</view>
      <view class="reward-price"><text class="reward-points">{{ reward.points }}</text><text class="unit">积分</text><Icon name="arrowUpRight" :size="18" /></view>
    </view>
  </view>
</template>
