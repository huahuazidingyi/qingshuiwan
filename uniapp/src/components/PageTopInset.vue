<script setup lang="ts">
let top = 0
// #ifdef MP-WEIXIN
const { statusBarHeight = 0 } = uni.getWindowInfo()
const capsule = uni.getMenuButtonBoundingClientRect()
// Keep page content below both the system status bar and WeChat's menu button.
top = capsule?.height > 0 && capsule.bottom > statusBarHeight
  ? capsule.bottom + Math.max(capsule.top - statusBarHeight, 6)
  : statusBarHeight + 44
// #endif
</script>

<template>
  <view v-if="top" :style="{ height: `${top}px` }" aria-hidden="true" />
</template>
