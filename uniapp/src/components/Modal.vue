<script setup lang="ts">
import { largeText } from '../store/text-mode';
defineProps<{ open: boolean; title: string }>()
const emit = defineEmits<{ (e: 'close'): void }>()
</script>

<template>
  <view v-if="open" class="modal-mask" :class="{ 'qsw-large-text': largeText }" @click="emit('close')">
    <view class="modal-card" @click.stop>
      <view class="modal-head">
        <view class="h3">{{ title }}</view>
        <view class="close" @click="emit('close')"><up-icon name="close" :size="18" ></up-icon></view>
      </view>
      <slot />
    </view>
  </view>
</template>

