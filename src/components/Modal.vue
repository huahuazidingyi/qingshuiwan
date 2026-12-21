<script setup lang="ts">
import Icon from './Icon.vue'
defineProps<{ open: boolean; title: string }>()
const emit = defineEmits<{ (e: 'close'): void }>()
</script>

<template>
  <view v-if="open" class="modal-mask" @click="emit('close')">
    <view class="modal-card" @click.stop>
      <view class="modal-head">
        <view class="h3">{{ title }}</view>
        <view class="close" @click="emit('close')"><Icon name="close" :size="18" /></view>
      </view>
      <slot />
    </view>
  </view>
</template>
