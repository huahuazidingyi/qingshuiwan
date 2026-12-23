<script setup lang="ts">
import { largeText } from '../store/text-mode';
const props = defineProps<{ reward: any }>()
const rewardIcon = () => ({ coffee: 'gift', craft: 'gift-fill', haircut: 'cut', vegetable: 'bag', reading: 'bookmark', health: 'heart' } as any)[props.reward.id] || 'gift'
function open() { uni.navigateTo({ url: `/pages/sub/reward-detail?id=${props.reward.id}` }) }
</script>

<template>
  <view class="reward-card" :class="{ 'qsw-large-text': largeText }" @click="open">
    <view class="reward-image" :class="reward.category === '公共服务' ? 'blue-art' : ''">
      <image v-if="reward.image" class="reward-cover" :src="reward.image" mode="aspectFill" />
      <up-icon v-else :name="rewardIcon()" :size="52" ></up-icon>
      <text class="image-tag">{{ reward.category }}</text>
    </view>
    <view class="reward-body">
      <view class="h3">{{ reward.title }}</view>
      <view class="muted">{{ reward.provider }}</view>
      <view class="reward-price"><text class="reward-points">{{ reward.points }}</text><text class="unit">积分</text><up-icon name="arrow-right" :size="18" ></up-icon></view>
    </view>
  </view>
</template>

