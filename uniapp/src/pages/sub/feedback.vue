<script setup lang="ts">
import AuthLoginModal from '../../components/AuthLoginModal.vue'
import { largeText } from '../../store/text-mode'
import { onShow } from '@dcloudio/uni-app'
import { ref, computed } from 'vue'
import { useCommunity } from '../../store/community'
import { hasResidentToken } from '../../../api/http'
import { promptLogin } from '../../store/auth-prompt'

const STATUS_TABS = ['全部', '待处理', '处理中', '已回复'] as const
type StatusTab = (typeof STATUS_TABS)[number]

const { state, refreshCommunity } = useCommunity()
onShow(() => {
  if (!hasResidentToken()) {
    void promptLogin({
      reason: '登录后可查看您提交的意见和社区回复',
      onSuccess: () => refreshCommunity(),
    })
    return
  }
  void refreshCommunity()
})
const tab = ref<StatusTab>('全部')

const list = computed<any[]>(() =>
  state.feedbacks.filter((item: any) => tab.value === '全部' || item.status === tab.value)
)

function statusTagClass(status: string): string {
  if (status === '处理中') return 'tag-blue'
  if (status === '已回复') return 'tag-green'
  return 'tag-gray'
}

function goDetail(id: string) {
  uni.navigateTo({ url: `/pages/sub/feedback-detail?id=${encodeURIComponent(id)}` })
}
function goSubmit() {
  uni.navigateTo({ url: '/pages/sub/feedback-submit' })
}
</script>

<template>
  <view :class="{ 'qsw-large-text': largeText }" class="page-pad feedback-page">
    <view class="feedback-banner">
      <text class="eyebrow">您的声音 · 社区来回应</text>
      <view class="feedback-banner-title">
        <view>社区意见箱</view>
        <view>有话好好说，我们认真听。</view>
      </view>
      <view class="feedback-banner-icon">
        <up-icon name="email" :size="62" ></up-icon>
      </view>
      <view class="feedback-banner-text">写下的每条意见都会被登记，社区将逐条回复处理结果。</view>
    </view>

    <view class="tabs">
      <view
        v-for="t in STATUS_TABS"
        :key="t"
        class="tab"
        :class="tab === t ? 'active' : ''"
        @click="tab = t"
      >
        {{ t }}
      </view>
    </view>

    <view
      v-for="item in list"
      :key="item.id"
      class="feedback-card"
      @click="goDetail(item.id)"
    >
      <view class="feedback-card-top">
        <text class="tag tag-blue">{{ item.category }}</text>
        <text class="tag" :class="statusTagClass(item.status)">{{ item.status }}</text>
      </view>
      <view class="feedback-card-title">{{ item.title }}</view>
      <view class="feedback-card-content">{{ item.content }}</view>
      <view v-if="item.reply" class="feedback-reply-preview">
        <up-icon name="chat" :size="13" ></up-icon>
        <text class="reply-preview-text">社区已回复：{{ item.reply }}</text>
      </view>
      <view class="feedback-card-footer">
        <view class="foot-item">
          <up-icon name="account" :size="13" ></up-icon>
          <text>{{ item.anonymous ? '匿名居民' : item.author }}</text>
        </view>
        <view class="foot-item">
          <up-icon name="clock" :size="13" ></up-icon>
          <text>{{ item.date }}</text>
        </view>
        <view class="foot-strong">
          <text>查看详情</text>
          <up-icon name="arrow-right" :size="13" ></up-icon>
        </view>
      </view>
    </view>

    <view v-if="!list.length" class="empty-state">
      <view class="ic"><up-icon name="email" :size="46" ></up-icon></view>
      <view class="h3">这里还没有意见</view>
      <view class="muted">点击下方按钮，把您的想法投进意见箱。</view>
    </view>

    <view class="feedback-fab" @click="goSubmit">
      <up-icon name="plus" :size="20" ></up-icon>
      <text>我要提意见</text>
    </view>
  </view>
    <AuthLoginModal />
</template>

<style scoped>
.feedback-page { padding: 28rpx 28rpx 200rpx; position: relative; }

.feedback-banner {
  position: relative;
  border-radius: 28rpx;
  background: #e8f3ec;
  padding: 44rpx;
  overflow: hidden;
}
.feedback-banner .eyebrow { color: #6f9a7c; font-size: calc(24rpx * var(--qsw-text-scale, 1)); letter-spacing: 2rpx; }
.feedback-banner-title {
  color: #3c6b4c;
  font-size: calc(50rpx * var(--qsw-text-scale, 1));
  line-height: 1.65;
  letter-spacing: 2rpx;
  margin-top: 18rpx;
  font-weight: 600;
  position: relative;
  z-index: 1;
}
.feedback-banner-icon {
  position: absolute;
  right: 40rpx;
  top: 80rpx;
  color: #9dc7a9;
  opacity: 0.8;
}
.feedback-banner-text {
  font-size: calc(28rpx * var(--qsw-text-scale, 1));
  color: #6f9a7c;
  line-height: 1.7;
  margin-top: 28rpx;
  position: relative;
  z-index: 1;
  max-width: 440rpx;
}

.tabs { margin: 32rpx 0 30rpx; }

.feedback-card {
  background: #fff;
  border: 1rpx solid #e4ece6;
  border-radius: 24rpx;
  padding: 34rpx;
  margin-bottom: 30rpx;
}
.feedback-card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16rpx;
}
.feedback-card-title {
  font-size: calc(38rpx * var(--qsw-text-scale, 1));
  line-height: 1.6;
  margin: 24rpx 0 16rpx;
  font-weight: 600;
  color: #3e5c48;
}
.feedback-card-content {
  font-size: calc(28rpx * var(--qsw-text-scale, 1));
  line-height: 1.8;
  color: #8a9b8e;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.feedback-reply-preview {
  display: flex;
  align-items: flex-start;
  gap: 12rpx;
  margin-top: 22rpx;
  padding: 18rpx 22rpx;
  background: #eef6ef;
  border-radius: 16rpx;
  color: #5d8a69;
  font-size: calc(26rpx * var(--qsw-text-scale, 1));
  line-height: 1.6;
}
.reply-preview-text { flex: 1; }
.feedback-card-footer {
  display: flex;
  align-items: center;
  gap: 24rpx;
  padding-top: 26rpx;
  margin-top: 26rpx;
  border-top: 1rpx solid #edf2ee;
  font-size: calc(26rpx * var(--qsw-text-scale, 1));
  color: #a0b1a4;
}
.foot-item { display: flex; align-items: center; gap: 8rpx; white-space: nowrap; }
.foot-strong {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 8rpx;
  font-size: calc(28rpx * var(--qsw-text-scale, 1));
  font-weight: 500;
  color: #5f9b76;
  white-space: nowrap;
}

.feedback-fab {
  position: fixed;
  left: 40rpx;
  right: 40rpx;
  bottom: 40rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16rpx;
  padding: 32rpx;
  border-radius: 60rpx;
  background: #168773;
  color: #fff;
  font-size: calc(38rpx * var(--qsw-text-scale, 1));
  font-weight: 600;
  box-shadow: 0 16rpx 44rpx rgba(22, 135, 115, 0.25);
  z-index: 20;
}
</style>


