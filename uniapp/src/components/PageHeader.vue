<script setup lang="ts">
import Icon from './Icon.vue'
defineProps<{ title: string; subtitle?: string; back?: boolean }>()
function goBack() {
  const pages = getCurrentPages()
  if (pages.length > 1) uni.navigateBack()
  else uni.switchTab({ url: '/pages/home/home' })
}
</script>

<template>
  <view class="page-heading">
    <view v-if="back" class="back" @click="goBack"><Icon name="back" :size="24" /></view>
    <view>
      <view class="h1">{{ title }}</view>
      <view v-if="subtitle" class="sub">{{ subtitle }}</view>
    </view>
  </view>
</template>
