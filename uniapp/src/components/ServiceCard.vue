<script setup lang="ts">
import { largeText } from '../store/text-mode';
import { useCommunity } from '../store/community'
const props = defineProps<{ service: any }>()
const { state } = useCommunity()
const artIcon = () => props.service.category === '环境保护' ? 'reload' : props.service.category === '邻里关爱' ? 'heart' : 'bookmark'
const record = () => state.serviceRecords.find((s: any) => s.serviceId === props.service.id)
function open() { uni.navigateTo({ url: `/pages/sub/service-detail?id=${props.service.id}` }) }
</script>

<template>
  <view class="service-card" :class="{ 'qsw-large-text': largeText }" @click="open">
    <image v-if="service.image" class="service-photo" :src="service.image" mode="aspectFill" />
    <view v-else class="service-photo service-art" :class="service.category === '邻里关爱' ? 'blue-art' : ''">
      <up-icon :name="artIcon()" :size="40" ></up-icon>
    </view>
    <view class="service-body">
      <view class="service-tags">
        <text class="tag tag-green">{{ service.category }}</text>
        <text v-if="record()" class="tag tag-blue">{{ record()!.status === 'completed' ? '已完成' : '已报名' }}</text>
      </view>
      <view class="h3">{{ service.title }}</view>
      <view class="meta"><up-icon name="clock" :size="13" ></up-icon> {{ service.time }}</view>
      <view class="service-bottom">
        <text class="meta"><up-icon name="map" :size="13" ></up-icon> {{ service.location }}</text>
        <text class="points-badge">+{{ service.points }}<text class="unit">积分</text></text>
      </view>
    </view>
  </view>
</template>

