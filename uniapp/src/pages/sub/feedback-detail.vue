<script setup lang="ts">
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { useCommunity } from '../../store/community'
import Icon from '../../components/Icon.vue'

const { state } = useCommunity()
const feedbackId = ref('')

onLoad((option: any) => {
  const raw = option?.id ? String(option.id) : ''
  try {
    feedbackId.value = raw ? decodeURIComponent(raw) : ''
  } catch {
    feedbackId.value = raw
  }
})

const item = computed<any>(() => state.feedbacks.find((f: any) => f.id === feedbackId.value))

function statusTagClass(status: string): string {
  if (status === '处理中') return 'tag-blue'
  if (status === '已回复') return 'tag-green'
  return 'tag-gray'
}

function backToInbox() {
  const pages = getCurrentPages()
  const prev: any = pages.length > 1 ? pages[pages.length - 2] : null
  if (prev && prev.route === 'pages/sub/feedback') {
    uni.navigateBack()
  } else {
    uni.redirectTo({ url: '/pages/sub/feedback' })
  }
}
</script>

<template>
  <view class="page-pad feedback-detail">
    <template v-if="!item">
      <view class="empty-state">
        <view class="h3">未找到该意见</view>
        <view class="muted">这条意见可能已被删除，返回意见箱看看吧。</view>
        <view class="primary-button empty-action" @click="backToInbox">返回意见箱</view>
      </view>
    </template>

    <template v-else>
      <view class="feedback-detail-head">
        <view class="topic-tags">
          <text class="tag tag-blue">{{ item.category }}</text>
          <text class="tag" :class="statusTagClass(item.status)">{{ item.status }}</text>
        </view>
        <view class="feedback-detail-title">{{ item.title }}</view>
        <view class="meta feedback-meta">
          <Icon name="user" :size="14" />
          <text>{{ item.anonymous ? '匿名居民' : item.author }}</text>
          <text class="meta-dot">·</text>
          <Icon name="clock" :size="14" />
          <text>{{ item.date }}</text>
        </view>
      </view>

      <view class="card detail-section">
        <view class="detail-section-title">意见内容</view>
        <view class="body-copy">{{ item.content }}</view>
        <view v-if="item.contact" class="body-copy contact-line">联系方式：{{ item.contact }}</view>
      </view>

      <view class="card detail-section feedback-reply-card">
        <view class="detail-section-title reply-title">
          <Icon name="comment" :size="16" />
          <text>社区回复</text>
        </view>
        <view v-if="item.reply" class="body-copy">{{ item.reply }}</view>
        <view v-else class="body-copy reply-placeholder">
          {{ item.status === '待处理' ? '工作人员尚未回复，请稍后再来查看。' : '工作人员正在处理您的意见，请耐心等待。' }}
        </view>
        <view class="feedback-status-line">
          <view class="dot" :class="item.reply ? 'done' : ''" />
          <text class="step">已登记</text>
          <view class="line" />
          <view class="dot" :class="item.status !== '待处理' ? 'done' : ''" />
          <text class="step">处理中</text>
          <view class="line" />
          <view class="dot" :class="item.status === '已回复' ? 'done' : ''" />
          <text class="step">已回复</text>
        </view>
      </view>
    </template>
  </view>
</template>

<style scoped>
.feedback-detail { padding: 40rpx 38rpx 48rpx; }

.feedback-detail-head { margin-bottom: 8rpx; }
.topic-tags { display: flex; gap: 14rpx; align-items: center; flex-wrap: wrap; }
.feedback-detail-title {
  font-size: 48rpx;
  font-weight: 700;
  line-height: 1.6;
  color: #2c423d;
  margin: 26rpx 0;
}
.feedback-meta { display: flex; align-items: center; flex-wrap: wrap; gap: 10rpx; color: #81918d; font-size: 24rpx; }
.meta-dot { color: #b3c0b9; }

.detail-section { margin: 34rpx 0; }
.detail-section-title {
  font-size: 34rpx;
  font-weight: 600;
  color: #253c39;
  margin-bottom: 26rpx;
}
.reply-title { display: flex; align-items: center; gap: 12rpx; color: #3e6a4d; }
.contact-line { margin-top: 12rpx; color: #81918d; font-size: 25rpx; }
.reply-placeholder { color: #95a79b; }

.feedback-status-line {
  display: flex;
  align-items: center;
  gap: 12rpx;
  margin-top: 36rpx;
  font-size: 28rpx;
  color: #8fa293;
}
.feedback-status-line .dot {
  width: 18rpx;
  height: 18rpx;
  border-radius: 50%;
  background: #d6e2d9;
  flex-shrink: 0;
}
.feedback-status-line .dot.done { background: #4f9d70; }
.feedback-status-line .line { flex: 1; height: 4rpx; background: #e3ebe4; }
.feedback-status-line .step { white-space: nowrap; }

.empty-action { margin-top: 24rpx; padding: 18rpx 40rpx; }
</style>
