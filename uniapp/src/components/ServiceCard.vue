<script setup lang="ts">
import Icon from './Icon.vue'
import { useCommunity } from '../store/community'
const props = defineProps<{ service: any }>()
const { state } = useCommunity()
const artIcon = () => props.service.category === '环境保护' ? 'leaf' : props.service.category === '邻里关爱' ? 'heartHandshake' : 'reading'
const record = () => state.serviceRecords.find((s: any) => s.serviceId === props.service.id)
function open() { uni.navigateTo({ url: `/pages/sub/service-detail?id=${props.service.id}` }) }
</script>

<template>
  <view class="service-card" @click="open">
    <image v-if="service.image" class="service-photo" :src="service.image" mode="aspectFill" />
    <view v-else class="service-photo service-art" :class="service.category === '邻里关爱' ? 'blue-art' : ''">
      <Icon :name="artIcon()" :size="40" />
    </view>
    <view class="service-body">
      <view class="service-tags">
        <text class="tag tag-green">{{ service.category }}</text>
        <text v-if="record()" class="tag tag-blue">{{ record()!.status === 'completed' ? '已完成' : '已报名' }}</text>
      </view>
      <view class="h3">{{ service.title }}</view>
      <view class="meta"><Icon name="clock" :size="13" /> {{ service.time }}</view>
      <view class="service-bottom">
        <text class="meta"><Icon name="pin" :size="13" /> {{ service.location }}</text>
        <text class="points-badge">+{{ service.points }}<text class="unit">积分</text></text>
      </view>
    </view>
  </view>
</template>
