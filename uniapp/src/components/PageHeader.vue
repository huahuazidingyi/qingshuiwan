<script setup lang="ts">
import { largeText } from '../store/text-mode';
defineProps<{ title: string; subtitle?: string; back?: boolean }>()
function goBack() {
  const pages = getCurrentPages()
  if (pages.length > 1) uni.navigateBack()
  else uni.switchTab({ url: '/pages/home/home' })
}
</script>

<template>
  <view class="page-heading" :class="{ 'qsw-large-text': largeText }">
    <view v-if="back" class="back" @click="goBack"><up-icon name="arrow-left" :size="24" ></up-icon></view>
    <view>
      <view class="h1">{{ title }}</view>
      <view v-if="subtitle" class="sub">{{ subtitle }}</view>
    </view>
  </view>
</template>

