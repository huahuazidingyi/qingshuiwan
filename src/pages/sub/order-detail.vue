<script setup lang="ts">
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { useCommunity } from '../../store/community'
import Icon from '../../components/Icon.vue'

const { state, rewards } = useCommunity()
const orderId = ref('')

onLoad((option: any) => {
  const raw = option?.id ? String(option.id) : ''
  try {
    orderId.value = raw ? decodeURIComponent(raw) : ''
  } catch {
    orderId.value = raw
  }
})

const order = computed<any>(() => state.orders.find((o: any) => o.id === orderId.value))
const reward = computed<any>(() => rewards.value.find((r: any) => r.id === order.value?.rewardId))

function goExchange() {
  uni.switchTab({ url: '/pages/exchange/exchange' })
}
function goPoints() {
  uni.navigateTo({ url: '/pages/sub/points' })
}
</script>

<template>
  <view class="page-pad order-detail-page">
    <view v-if="!order || !reward" class="empty-state">
      <text>未找到此兑换记录</text>
    </view>

    <template v-else>
      <view class="success-block">
        <view class="success-icon">
          <Icon name="check" :size="36" />
        </view>
        <view class="success-title">兑换成功</view>
        <view class="success-sub">一份善意，兑换一份美好</view>
      </view>

      <view class="ticket-card">
        <view class="ticket-top">
          <text class="tag tag-green">{{ order.status === 'unused' ? '待使用' : '已使用' }}</text>
          <Icon name="ticket" :size="23" />
        </view>
        <view class="ticket-title">{{ reward.title }}</view>
        <view class="ticket-provider">{{ reward.provider }}</view>
        <view class="ticket-code">
          <text class="ticket-code-label">兑换码</text>
          <text class="ticket-code-value">{{ order.code }}</text>
        </view>
        <view class="ticket-meta">
          <text class="meta-label">消耗积分</text>
          <text class="meta-value">{{ reward.points }} 积分</text>
          <text class="meta-label">兑换时间</text>
          <text class="meta-value">{{ order.date }}</text>
          <text class="meta-label">凭证编号</text>
          <text class="meta-value">{{ order.id }}</text>
        </view>
      </view>

      <view class="notice">
        <Icon name="shield" :size="19" />
        <text class="notice-text">
          正式上线后，商家或社区工作人员核验兑换码后提供对应权益。当前不接入真实核销系统。
        </text>
      </view>

      <view class="primary-button full-width" @click="goExchange">
        <text>继续兑换</text>
        <Icon name="gift" :size="17" />
      </view>

      <view class="text-button" @click="goPoints">
        <text>查看积分变化</text>
        <Icon name="chevron" :size="14" />
      </view>
    </template>
  </view>
</template>

<style scoped>
.order-detail-page { padding: 28rpx 24rpx 60rpx; }

.success-block { text-align: center; padding: 22rpx 0 50rpx; }
.success-icon {
  display: inline-flex;
  height: 134rpx;
  width: 134rpx;
  border-radius: 50%;
  background: #e8f4ed;
  align-items: center;
  justify-content: center;
  color: #3f9e78;
  margin-bottom: 30rpx;
}
.success-title { font-size: 46rpx; font-weight: 600; color: #253c39; }
.success-sub { font-size: 28rpx; color: #94a899; margin-top: 20rpx; }

.ticket-card {
  background: #fff;
  border: 1rpx solid #e2eae4;
  border-radius: 28rpx;
  padding: 40rpx;
  text-align: center;
  box-shadow: 0 12rpx 26rpx rgba(34, 69, 53, 0.02);
}
.ticket-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #8ead96;
}
.ticket-title { font-size: 44rpx; margin: 38rpx 0 20rpx; font-weight: 600; color: #253c39; }
.ticket-provider { font-size: 26rpx; color: #95a798; }
.ticket-code {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 30rpx;
  border-top: 1rpx dashed #dde8df;
  border-bottom: 1rpx dashed #dde8df;
  margin: 46rpx -40rpx 0;
  padding: 44rpx 30rpx;
  background: #f9fcf9;
}
.ticket-code-label { font-size: 26rpx; color: #87a28e; }
.ticket-code-value {
  font-size: 66rpx;
  letter-spacing: 8rpx;
  color: #305f46;
  font-family: monospace;
  font-weight: 500;
}
.ticket-meta {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 24rpx;
  text-align: left;
  font-size: 24rpx;
  margin-top: 40rpx;
  color: #a1b3a5;
}
.meta-label { flex-shrink: 0; }
.meta-value {
  text-align: right;
  font-size: 24rpx;
  color: #789180;
  font-weight: 500;
  overflow-wrap: anywhere;
  word-break: break-all;
}

.notice { margin: 30rpx 0; }
.notice-text { flex: 1; font-size: 24rpx; line-height: 1.8; }

.full-width { width: 100%; margin-top: 28rpx; }

.text-button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
  margin-top: 28rpx;
  padding: 12rpx 0;
  color: #6b9d7f;
  font-size: 24rpx;
}
</style>
