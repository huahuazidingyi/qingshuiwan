<script setup lang="ts">
import AuthLoginModal from '../../components/AuthLoginModal.vue'
import { largeText } from '../../store/text-mode'
import { ref, computed } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { useCommunity } from '../../store/community'
import { hasResidentToken } from '../../../api/http'
import { promptLogin } from '../../store/auth-prompt'

const { state, rewards, refreshCommunity, loading, loadError } = useCommunity()
const orderId = ref('')
onShow(() => {
  if (!hasResidentToken()) {
    void promptLogin({
      reason: '登录后可查看您的兑换权益和凭证',
      onSuccess: () => refreshCommunity(),
    })
    return
  }
  void refreshCommunity()
})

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
  <view :class="{ 'qsw-large-text': largeText }" class="page-pad order-detail-page">
    <view v-if="!order" class="empty-state">
      <text>{{ loading ? '正在加载兑换记录…' : loadError || '未找到此兑换记录' }}</text>
      <view v-if="!loading && loadError" class="text-button" @click="refreshCommunity">重新加载</view>
    </view>

    <template v-else>
      <view class="success-block">
        <view class="success-icon">
          <up-icon :name="order.status === 'cancelled' ? 'close' : 'checkmark'" :size="36" ></up-icon>
        </view>
        <view class="success-title">{{ order.status === 'cancelled' ? '兑换已取消' : order.status === 'used' ? '兑换已核销' : '兑换成功' }}</view>
        <view v-if="order.status === 'unused'" class="success-sub">一份善意，兑换一份美好</view>
      </view>

      <view class="ticket-card">
        <view class="ticket-top">
          <text class="tag tag-green">{{ order.status === 'cancelled' ? '已取消' : order.status === 'unused' ? '待使用' : '已使用' }}</text>
          <up-icon name="coupon" :size="23" ></up-icon>
        </view>
        <view class="ticket-title">{{ order.rewardTitle || reward?.title || "兑换权益" }}</view>
        <view class="ticket-provider">{{ order.rewardProvider || reward?.provider }}</view>
        <view v-if="order.status === 'unused'" class="ticket-code">
          <text class="ticket-code-label">兑换码</text>
          <text class="ticket-code-value">{{ order.code }}</text>
        </view>
        <view class="ticket-meta">
          <text class="meta-label">消耗积分</text>
          <text class="meta-value">{{ order.pointsSpent ?? reward?.points ?? "—" }} 积分</text>
          <text class="meta-label">兑换时间</text>
          <text class="meta-value">{{ order.date }}</text>
          <text class="meta-label">凭证编号</text>
          <text class="meta-value">{{ order.orderNo ?? order.id }}</text>
        </view>
      </view>

      <view class="notice">
        <up-icon name="lock" :size="19" ></up-icon>
        <text class="notice-text">
          {{ order.status === 'unused' ? '请向商家或社区工作人员出示兑换码。' : '此兑换码不可再次使用。' }}
        </text>
      </view>

      <view class="primary-button full-width" @click="goExchange">
        <text>继续兑换</text>
        <up-icon name="coupon" :size="17" ></up-icon>
      </view>

      <view class="text-button" @click="goPoints">
        <text>查看积分变化</text>
        <up-icon name="arrow-right" :size="14" ></up-icon>
      </view>
    </template>
  </view>
    <AuthLoginModal />
</template>

<style scoped>
.order-detail-page { padding: 28rpx 28rpx 60rpx; }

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
.success-title { font-size: calc(46rpx * var(--qsw-text-scale, 1)); font-weight: 600; color: #253c39; }
.success-sub { font-size: calc(28rpx * var(--qsw-text-scale, 1)); color: #94a899; margin-top: 20rpx; }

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
.ticket-title { font-size: calc(44rpx * var(--qsw-text-scale, 1)); margin: 38rpx 0 20rpx; font-weight: 600; color: #253c39; }
.ticket-provider { font-size: calc(26rpx * var(--qsw-text-scale, 1)); color: #95a798; }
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
.ticket-code-label { font-size: calc(26rpx * var(--qsw-text-scale, 1)); color: #87a28e; }
.ticket-code-value {
  font-size: calc(66rpx * var(--qsw-text-scale, 1));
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
  font-size: calc(24rpx * var(--qsw-text-scale, 1));
  margin-top: 40rpx;
  color: #a1b3a5;
}
.meta-label { flex-shrink: 0; }
.meta-value {
  text-align: right;
  font-size: calc(24rpx * var(--qsw-text-scale, 1));
  color: #789180;
  font-weight: 500;
  overflow-wrap: anywhere;
  word-break: break-all;
}

.notice { margin: 30rpx 0; }
.notice-text { flex: 1; font-size: calc(24rpx * var(--qsw-text-scale, 1)); line-height: 1.8; }

.full-width { width: 100%; margin-top: 28rpx; }

.text-button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
  margin-top: 28rpx;
  padding: 12rpx 0;
  color: #6b9d7f;
  font-size: calc(24rpx * var(--qsw-text-scale, 1));
}
</style>


