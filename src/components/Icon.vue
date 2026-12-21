<script setup lang="ts">
import { computed } from 'vue'
const props = defineProps<{ name: string; size?: number; color?: string }>()
// 用emoji/字符近似 lucide 图标，保证小程序内可见且风格统一
const map: Record<string, string> = {
  home: '🏠', heartHandshake: '🤝', messageCircle: '💬', gift: '🎁', user: '👤',
  handHeart: '🫶', calendar: '📅', mailbox: '📮', leaf: '🌿', check: '✅',
  clock: '🕐', pin: '📍', arrowRight: '›', arrowUpRight: '↗', chevron: '›',
  coffee: '☕', craft: '🌱', haircut: '✂️', vegetable: '🥬', reading: '📖', health: '🩺', users: '👥',
  bell: '🔔', help: '⚙️', large: '🔤', back: '‹', more: '•••', close: '✕',
  heart: '♡', heartFilled: '♥', comment: '💬', plus: '＋', camera: '📷',
  star: '⭐', ticket: '🎫', coins: '🪙', shield: '🛡️', sparkles: '✨',
}
const glyph = computed(() => map[props.name] || '•')
</script>

<template>
  <text class="ui-icon" :style="{ fontSize: (size || 20) + 'px', color: color || 'inherit' }">{{ glyph }}</text>
</template>

<style scoped>
.ui-icon { line-height: 1; }
</style>
