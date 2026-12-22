<script setup lang="ts">
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { useCommunity } from '../../store/community'
import Icon from '../../components/Icon.vue'
import Modal from '../../components/Modal.vue'

const { state, rewards, redeem } = useCommunity()
const rewardId = ref('')
const confirm = ref(false)
const error = ref('')

onLoad((option: any) => {
  const raw = option?.id ? String(option.id) : ''
  try {
    rewardId.value = raw ? decodeURIComponent(raw) : ''
  } catch {
    rewardId.value = raw
  }
})

const reward = computed<any>(() => rewards.value.find((item: any) => item.id === rewardId.value))
const stock = computed(() => {
  if (!reward.value) return 0
  return reward.value.stock - state.orders.filter((o: any) => o.rewardId === rewardId.value).length
})
const affordable = computed(() => !!reward.value && state.balance >= reward.value.points)

const rewardIcons: Record<string, string> = {
  coffee: 'coffee',
  craft: 'craft',
  haircut: 'haircut',
  vegetable: 'vegetable',
  reading: 'reading',
  health: 'health',
}
function rewardIcon(): string {
  return rewardIcons[reward.value?.id] || 'users'
}

function openConfirm() {
  if (!affordable.value || stock.value <= 0) return
  error.value = ''
  confirm.value = true
}
function closeConfirm() {
  confirm.value = false
}
function submit() {
  if (!reward.value) return
  const result: any = redeem(rewardId.value)
  if (result.ok && result.orderId) {
    confirm.value = false
    uni.navigateTo({ url: `/pages/sub/order-detail?id=${encodeURIComponent(result.orderId)}` })
  } else {
    error.value = result.message
  }
}
function backToExchange() {
  uni.switchTab({ url: '/pages/exchange/exchange' })
}
</script>

<template>
  <view class="page-pad reward-detail-page">
    <template v-if="!reward">
      <view class="empty-state">
        <view class="h3">兑换项目未找到</view>
        <view class="muted">该权益可能已下架，返回列表看看其他好礼。</view>
      </view>
      <view class="primary-button" @click="backToExchange">返回积分通兑</view>
    </template>

    <template v-else>
      <view class="reward-detail-image">
        <image v-if="reward.image" class="reward-detail-img" :src="reward.image" mode="aspectFill" />
        <Icon v-else :name="rewardIcon()" :size="72" />
        <text class="image-tag">{{ reward.category }}</text>
      </view>

      <view class="detail-summary">
        <view class="detail-title">{{ reward.title }}</view>
        <view class="provider-line">
          <Icon name="pin" :size="14" />
          <text>{{ reward.provider }}</text>
        </view>
        <view class="detail-price">
          <view class="detail-price-value">
            <text class="detail-price-num">{{ reward.points }}</text>
            <text class="detail-price-unit">积分</text>
          </view>
          <text class="detail-price-stock">剩余 {{ stock }} 份</text>
        </view>
      </view>

      <view class="notice compact">
        <Icon name="shield" :size="18" />
        <text class="notice-text">社区统一积分账户 · 无需现金支付</text>
      </view>

      <view class="card detail-section">
        <view class="detail-section-title">权益介绍</view>
        <view class="body-copy">{{ reward.description }}</view>
        <view class="detail-row">
          <text>服务提供方</text>
          <text class="detail-row-value">{{ reward.provider }}</text>
        </view>
        <view class="detail-row">
          <text>兑换方式</text>
          <text class="detail-row-value">积分兑换，凭码使用</text>
        </view>
      </view>

      <view class="card detail-section">
        <view class="detail-section-title">兑换与使用规则</view>
        <view class="bullet-list">
          <view v-for="(r, i) in reward.rules || []" :key="i" class="bullet-item">
            <text class="bullet-index">{{ i + 1 }}.</text>
            <text class="bullet-text">{{ r }}</text>
          </view>
        </view>
      </view>

      <view class="action-dock">
        <view class="dock-info">
          <view class="dock-balance">
            可用 <text class="dock-balance-num">{{ state.balance }}</text> 积分
          </view>
          <view v-if="!affordable" class="error-message">
            积分不足，还差 {{ reward.points - state.balance }} 积分
          </view>
        </view>
        <view
          class="primary-button dock-button"
          :class="!affordable || stock <= 0 ? 'is-disabled' : ''"
          @click="openConfirm"
        >
          {{ stock <= 0 ? '暂时兑完' : !affordable ? '积分不足' : '立即兑换' }}
        </view>
      </view>

      <Modal :open="confirm" title="确认积分兑换" @close="closeConfirm">
        <view class="confirm-reward">
          <view class="confirm-icon">
            <Icon :name="rewardIcon()" :size="30" />
          </view>
          <view class="confirm-reward-info">
            <view class="confirm-reward-title">{{ reward.title }}</view>
            <view class="confirm-reward-provider">{{ reward.provider }}</view>
          </view>
        </view>
        <view class="confirm-cost">
          <text class="confirm-cost-label">本次使用</text>
          <view>
            <text class="confirm-cost-num">{{ reward.points }}</text>
            <text class="confirm-cost-unit">积分</text>
          </view>
        </view>
        <view class="detail-row">
          <text>兑换后余额</text>
          <text class="detail-row-value">{{ state.balance - reward.points }} 积分</text>
        </view>
        <view class="body-copy confirm-tip">
          确认后将从统一积分账户扣除相应积分，并生成兑换凭证。
        </view>
        <view v-if="error" class="error-message">{{ error }}</view>
        <view class="modal-actions">
          <view class="secondary-button" @click="closeConfirm">再看看</view>
          <view class="primary-button" @click="submit">确认兑换</view>
        </view>
      </Modal>
    </template>
  </view>
</template>

<style scoped>
.reward-detail-page { padding: 28rpx 24rpx 60rpx; }

.reward-detail-image {
  position: relative;
  height: 428rpx;
  border-radius: 26rpx;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #edf3e9;
  color: #78a487;
}
.reward-detail-img { width: 100%; height: 100%; display: block; }
.reward-detail-image .image-tag {
  position: absolute;
  left: 18rpx;
  top: 18rpx;
  background: rgba(255, 255, 255, 0.86);
  color: #697f6f;
  font-size: 22rpx;
  line-height: 1.5;
  padding: 6rpx 14rpx;
  border-radius: 8rpx;
}

.detail-summary { margin: 34rpx 0; }
.detail-title { font-size: 46rpx; font-weight: 600; line-height: 1.65; color: #253c39; }
.provider-line {
  display: flex;
  align-items: center;
  gap: 10rpx;
  font-size: 26rpx;
  color: #94a799;
  margin-top: 16rpx;
}
.detail-price {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 30rpx 0;
}
.detail-price-value { display: flex; align-items: baseline; color: #168773; }
.detail-price-num { font-size: 68rpx; font-weight: 500; font-family: Arial, sans-serif; line-height: 1.2; }
.detail-price-unit { font-size: 28rpx; margin-left: 8rpx; }
.detail-price-stock { font-size: 26rpx; color: #98a99d; }

.notice.compact { align-items: center; margin: 24rpx 0; }
.notice-text { flex: 1; font-size: 25rpx; line-height: 1.7; }

.detail-section { margin: 34rpx 0; }
.detail-section-title {
  font-size: 34rpx;
  font-weight: 600;
  color: #253c39;
  margin-bottom: 26rpx;
}

.detail-row {
  display: flex;
  justify-content: space-between;
  gap: 30rpx;
  padding: 24rpx 0;
  border-bottom: 1rpx solid #edf1ee;
  font-size: 26rpx;
  color: #95a79b;
  line-height: 1.7;
}
.detail-row:last-child { border-bottom: 0; }
.detail-row-value { color: #647e6b; font-size: 26rpx; font-weight: 500; text-align: right; }

.bullet-list { display: flex; flex-direction: column; gap: 10rpx; }
.bullet-item {
  display: flex;
  align-items: flex-start;
  gap: 8rpx;
  padding-left: 4rpx;
  font-size: 26rpx;
  color: #809488;
  line-height: 2;
}
.bullet-index { color: #168773; flex-shrink: 0; }
.bullet-text { flex: 1; }

.action-dock {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24rpx;
  background: #fff;
  padding: 28rpx;
  border: 1rpx solid #e2eae5;
  border-radius: 24rpx;
  margin: 44rpx 0 0;
}
.dock-info { flex: 1; min-width: 0; }
.dock-balance { font-size: 26rpx; color: #81968a; }
.dock-balance-num { color: #168773; font-weight: 600; }
.dock-button { min-width: 260rpx; flex-shrink: 0; }
.dock-button.is-disabled { opacity: 0.45; }

.error-message {
  font-size: 26rpx;
  line-height: 1.8;
  color: #bd6e54;
  margin: 16rpx 0;
}

.confirm-reward { display: flex; gap: 22rpx; align-items: center; padding: 28rpx 0; }
.confirm-icon {
  height: 108rpx;
  width: 108rpx;
  border-radius: 20rpx;
  background: #edf4ed;
  color: #72a084;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.confirm-reward-info { flex: 1; min-width: 0; }
.confirm-reward-title { font-size: 32rpx; font-weight: 500; color: #253c39; }
.confirm-reward-provider { font-size: 26rpx; color: #a0b1a3; margin-top: 14rpx; }

.confirm-cost {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1rpx solid #eaf0eb;
  padding: 32rpx 0;
}
.confirm-cost-label { font-size: 28rpx; color: #9aac9e; }
.confirm-cost-num { font-size: 70rpx; color: #168773; font-family: Arial, sans-serif; font-weight: 500; }
.confirm-cost-unit { font-size: 26rpx; margin-left: 8rpx; color: #168773; }
.confirm-tip { margin-top: 20rpx; }

.modal-actions { display: flex; gap: 20rpx; margin-top: 28rpx; }
.modal-actions .secondary-button,
.modal-actions .primary-button { flex: 1; }
</style>
