<script setup lang="ts">
import AuthLoginModal from '../../components/AuthLoginModal.vue'
import { largeText } from '../../store/text-mode'
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { useCommunity } from '../../store/community'
import Modal from '../../components/Modal.vue'

const { state, services, enroll, completeService } = useCommunity()

const serviceId = ref('')
onLoad((option: any) => {
  const raw = option?.id ? String(option.id) : ''
  try {
    serviceId.value = raw ? decodeURIComponent(raw) : ''
  } catch {
    serviceId.value = raw
  }
})

const isEnrollOpen = ref(false)
const isCompleteOpen = ref(false)
const feedback = ref<string | null>(null)

const service = computed<any>(() => services.value.find((item: any) => item.id === serviceId.value))
const record = computed<any>(() => state.serviceRecords.find((item: any) => item.serviceId === service.value?.id))
const isCompleted = computed(() => record.value?.status === 'completed')
const isRegistered = computed(() => record.value?.status === 'registered')
const remaining = computed(() => {
  if (!service.value) return 0
  const occupied = service.value.enrolled
  return Math.max(0, service.value.capacity - occupied)
})
const isFull = computed(() => remaining.value <= 0 && !record.value)

async function handleEnroll() {
  if (!service.value) return
  const result = await enroll(service.value.id)
  if (result.needLogin) return
  feedback.value = result.message
  if (result.ok) isEnrollOpen.value = false
}

async function handleComplete() {
  if (!service.value) return
  const result = await completeService(service.value.id)
  if (result.needLogin) return
  feedback.value = result.message
  if (result.ok) isCompleteOpen.value = false
}

function goVolunteer() {
  uni.navigateTo({ url: '/pages/sub/volunteer' })
}
function goPoints() {
  uni.navigateTo({ url: '/pages/sub/points' })
}
function goMyServices() {
  uni.navigateTo({ url: '/pages/sub/profile-view?view=services' })
}
</script>

<template>
  <view :class="{ 'qsw-large-text': largeText }" class="community-page detail-page">
    <!-- 未找到服务 -->
    <view v-if="!service" class="empty-state card empty-card">
      <view class="ic"><text class="warn-ico-lg">!</text></view>
      <view class="h3">未找到这项服务</view>
      <view class="muted">它可能已结束或暂时下架，返回服务列表看看其他活动吧。</view>
      <view class="primary-button empty-action" @click="goVolunteer">返回服务列表</view>
    </view>

    <template v-else>
      <!-- 封面 -->
      <view class="detail-cover">
        <image
          v-if="service.image"
          class="detail-cover-img"
          :src="service.image"
          mode="aspectFill"
        />
        <view v-else class="detail-cover-placeholder">
          <up-icon name="heart" :size="44" ></up-icon>
        </view>
        <view class="detail-cover-overlay" />
        <view class="detail-cover-content">
          <view class="service-tags">
            <text class="tag tag-green">{{ service.category }}</text>
            <text v-if="isCompleted" class="status-pill is-complete">已完成</text>
            <text v-if="isRegistered" class="status-pill is-complete">已报名</text>
          </view>
          <view class="detail-title">{{ service.title }}</view>
          <text class="points-badge cover-points">完成可得 +{{ service.points }} 积分</text>
        </view>
      </view>

      <!-- 服务简介 -->
      <view class="card detail-summary">
        <view class="summary-desc">{{ service.description }}</view>
        <view class="detail-grid">
          <view class="detail-row">
            <view class="detail-icon detail-icon--calendar"><up-icon name="calendar" :size="20" ></up-icon></view>
            <view class="detail-row-body">
              <view class="detail-row-label">活动时间</view>
              <view class="detail-row-value">{{ service.time }}</view>
            </view>
          </view>
          <view class="detail-row">
            <view class="detail-icon detail-icon--map"><up-icon name="map" :size="20" ></up-icon></view>
            <view class="detail-row-body">
              <view class="detail-row-label">服务地点</view>
              <view class="detail-row-value">{{ service.location }}</view>
            </view>
          </view>
          <view class="detail-row">
            <view class="detail-icon detail-icon--clock"><up-icon name="clock" :size="20" ></up-icon></view>
            <view class="detail-row-body">
              <view class="detail-row-label">服务时长</view>
              <view class="detail-row-value">{{ service.duration }}</view>
            </view>
          </view>
          <view class="detail-row">
            <view class="detail-icon detail-icon--account"><up-icon name="account" :size="20" ></up-icon></view>
            <view class="detail-row-body">
              <view class="detail-row-label">报名情况</view>
              <view class="detail-row-value">剩余 {{ remaining }} / {{ service.capacity }} 个名额</view>
            </view>
          </view>
        </view>
      </view>

      <!-- 参与说明 -->
      <view class="card detail-content">
        <view class="eyebrow">SERVICE NOTES</view>
        <view class="section-title">参与说明</view>
        <view class="body-copy">
          请在约定时间前抵达集合地点，与现场社区工作人员确认服务安排。服务完成后，社区将进行确认并记录你的志愿服务积分。
        </view>
        <view class="bullet-list">
          <view v-for="(requirement, idx) in (service.requirements || [])" :key="idx" class="bullet-item">
            <view class="bullet-icon"><up-icon name="checkmark" :size="17" ></up-icon></view>
            <text class="bullet-text">{{ requirement }}</text>
          </view>
        </view>
      </view>

      <!-- 积分说明 -->
      <view class="notice">
        <up-icon name="lock" :size="20" ></up-icon>
        <view class="notice-body">
          <view class="notice-title">积分温馨提示</view>
          <view class="notice-text">报名仅保留活动名额；参加活动并经社区确认后，积分才会到账。</view>
        </view>
      </view>

      <!-- 操作反馈 -->
      <view v-if="feedback" class="feedback-block">
        <up-icon name="checkmark" :size="22" ></up-icon>
        <view class="feedback-body">
          <view class="feedback-title">{{ isCompleted ? '服务已完成' : '操作成功' }}</view>
          <view class="feedback-text">{{ feedback }}</view>
        </view>
        <view v-if="isCompleted" class="success-link" @click="goPoints">
          <text>查看积分</text>
          <up-icon name="arrow-right" :size="15" ></up-icon>
        </view>
        <view v-if="isRegistered && !isCompleted" class="success-link" @click="goMyServices">
          <text>我的服务</text>
          <up-icon name="arrow-right" :size="15" ></up-icon>
        </view>
      </view>

      <!-- 底部操作区 -->
      <view class="action-dock">
        <!-- 已完成 -->
        <template v-if="isCompleted">
          <view class="action-status">
            <up-icon name="checkmark" :size="20" ></up-icon>
            <view class="action-status-body">
              <view class="action-status-title">本次服务已完成</view>
              <view class="action-status-desc">积分已记录，可前往积分中心查看</view>
            </view>
          </view>
          <view class="primary-button" @click="goPoints">查看我的积分</view>
        </template>

        <template v-else-if="record?.status === 'cancelled'">
          <view class="action-status">此报名已取消</view>
        </template>

        <!-- 已报名 -->
        <template v-else-if="isRegistered">
          <view class="action-status">
            <up-icon name="calendar" :size="20" ></up-icon>
            <view class="action-status-body">
              <view class="action-status-title">你已成功报名</view>
              <view class="action-status-desc">请按时参加，完成后等待社区确认</view>
            </view>
          </view>
          <view class="action-buttons">
            <view class="secondary-button" @click="goMyServices">我的服务</view>
            <view class="primary-button" @click="isCompleteOpen = true">确认完成服务</view>
          </view>
        </template>

        <!-- 名额已满 -->
        <template v-else-if="isFull">
          <view class="action-status">
            <up-icon name="account" :size="20" ></up-icon>
            <view class="action-status-body">
              <view class="action-status-title">当前名额已满</view>
              <view class="action-status-desc">可返回列表浏览其他社区服务</view>
            </view>
          </view>
          <view class="secondary-button" @click="goVolunteer">返回服务列表</view>
        </template>

        <!-- 可报名 -->
        <template v-else>
          <view class="action-status">
            <up-icon name="account" :size="20" ></up-icon>
            <view class="action-status-body">
              <view class="action-status-title">尚余 {{ remaining }} 个名额</view>
              <view class="action-status-desc">报名成功后，可在“我的服务”查看</view>
            </view>
          </view>
          <view class="primary-button" @click="isEnrollOpen = true">立即报名</view>
        </template>
      </view>

      <!-- 报名确认弹窗 -->
      <Modal :open="isEnrollOpen" title="确认报名" @close="isEnrollOpen = false">
        <view class="modal-copy">
          <view class="modal-lead">
            即将报名「{{ service.title }}」。请确认你能在 {{ service.time }} 到达 {{ service.location }}。
          </view>
          <view class="notice compact-notice">
            <text class="warn-ico">!</text>
            <view class="notice-text">参加活动并经社区确认后获得积分，报名不会直接发放积分。</view>
          </view>
          <view class="modal-actions">
            <view class="secondary-button" @click="isEnrollOpen = false">暂不报名</view>
            <view class="primary-button" @click="handleEnroll">确认报名</view>
          </view>
        </view>
      </Modal>

      <!-- 完成服务确认弹窗 -->
      <Modal :open="isCompleteOpen" title="完成服务确认" @close="isCompleteOpen = false">
        <view class="modal-copy">
          <view class="notice compact-notice">
            <text class="warn-ico">!</text>
            <view class="notice-text">确认后将把本次服务标记为已完成，积分将发放给志愿者。</view>
          </view>
          <view class="modal-actions">
            <view class="secondary-button" @click="isCompleteOpen = false">取消</view>
            <view class="primary-button" @click="handleComplete">确认完成</view>
          </view>
        </view>
      </Modal>
    </template>
  </view>
    <AuthLoginModal />
</template>

<style scoped>
.detail-page { padding: 28rpx 24rpx 60rpx; }

/* 空状态 */
.empty-card { padding: 72rpx 40rpx; }
.warn-ico { font-size: calc(34rpx * var(--qsw-text-scale, 1)); line-height: 1; flex-shrink: 0; }
.warn-ico-lg { font-size: calc(52rpx * var(--qsw-text-scale, 1)); line-height: 1; }
.empty-action { margin-top: 28rpx; padding: 20rpx 44rpx; }

/* 封面 */
.detail-cover {
  position: relative;
  height: 410rpx;
  width: 100%;
  border-radius: 26rpx;
  overflow: hidden;
  background: #e8f2e9;
  display: block;
}
.detail-cover-img { height: 100%; width: 100%; display: block; }
.detail-cover-placeholder {
  height: 100%;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #7da68a;
  background: #e4f1e9;
}
.detail-cover-overlay {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  background: linear-gradient(0deg, rgba(36, 70, 50, 0.86), rgba(36, 70, 50, 0) 80%);
}
.detail-cover-content {
  position: absolute;
  bottom: 36rpx;
  left: 32rpx;
  right: 32rpx;
}
.detail-cover-content .service-tags { display: flex; gap: 10rpx; }
.detail-cover-content .detail-title {
  font-size: calc(46rpx * var(--qsw-text-scale, 1));
  font-weight: 600;
  color: #fff;
  line-height: 1.6;
  margin: 16rpx 0;
}
.cover-points { font-size: calc(30rpx * var(--qsw-text-scale, 1)); color: #e4d3ac; }

/* 简介 */
.detail-summary { margin: 34rpx 0; }
.summary-desc {
  font-size: calc(28rpx * var(--qsw-text-scale, 1));
  line-height: 1.9;
  color: #607c6b;
  margin-bottom: 26rpx;
}
.detail-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 22rpx;
}
.detail-row {
  display: flex;
  justify-content: flex-start;
  align-items: flex-start;
  gap: 16rpx;
  padding: 24rpx 0;
  border-bottom: 1rpx solid #edf2ed;
  line-height: 1.7;
}
.detail-icon {
  width: 40rpx;
  height: 40rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 4rpx;
  color: #8cad95;
  flex-shrink: 0;
  transform-origin: center;
}
.detail-icon--calendar { transform: scale(1.14); }
.detail-icon--map { transform: scale(0.88); }
.detail-icon--clock { transform: scale(1.14); }
.detail-icon--account { transform: scale(0.88); }
.detail-row-body { flex: 1; min-width: 0; }
.detail-row-label {
  display: block;
  font-size: calc(22rpx * var(--qsw-text-scale, 1));
  color: #a2b4a5;
}
.detail-row-value {
  display: block;
  font-size: calc(24rpx * var(--qsw-text-scale, 1));
  font-weight: 500;
  color: #647e6b;
  line-height: 1.8;
  margin-top: 10rpx;
}

/* 参与说明 */
.detail-content { padding: 28rpx 26rpx 32rpx; }
.eyebrow {
  color: #71937e;
  font-size: calc(22rpx * var(--qsw-text-scale, 1));
  letter-spacing: 2rpx;
}
.detail-content .section-title {
  font-size: calc(36rpx * var(--qsw-text-scale, 1));
  font-weight: 600;
  color: #2c423d;
  margin: 16rpx 0 8rpx;
}
.detail-content .body-copy {
  margin: 16rpx 0 8rpx;
}
.detail-content .bullet-list { margin-top: 8rpx; }
.bullet-item {
  display: flex;
  align-items: flex-start;
  gap: 14rpx;
  margin: 20rpx 0;
  line-height: 1.9;
}
.bullet-icon { display: flex; margin-top: 4rpx; flex-shrink: 0; }
.bullet-text {
  flex: 1;
  font-size: calc(27rpx * var(--qsw-text-scale, 1));
  color: #607c6b;
}

/* 积分说明 */
.detail-page .notice { margin: 34rpx 0 0; align-items: flex-start; }
.notice-body { flex: 1; min-width: 0; }
.notice-title {
  font-size: calc(26rpx * var(--qsw-text-scale, 1));
  font-weight: 600;
  color: #507660;
  display: block;
  margin-bottom: 8rpx;
}
.notice-text {
  font-size: calc(25rpx * var(--qsw-text-scale, 1));
  line-height: 1.8;
  color: #507660;
}

/* 操作反馈 */
.feedback-block {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 20rpx;
  background: #e8f5eb;
  border: 1rpx solid #dceee1;
  border-radius: 22rpx;
  padding: 32rpx;
  margin: 28rpx 0 0;
  color: #7eaa8b;
}
.feedback-body { flex: 1; min-width: 0; }
.feedback-title { font-size: calc(28rpx * var(--qsw-text-scale, 1)); font-weight: 500; color: #3f9e78; }
.feedback-text { font-size: calc(24rpx * var(--qsw-text-scale, 1)); margin-top: 8rpx; line-height: 1.8; color: #607c6b; }
.success-link {
  display: flex;
  align-items: center;
  gap: 8rpx;
  color: #7aa589;
  font-size: calc(26rpx * var(--qsw-text-scale, 1));
  margin-left: auto;
}

/* 操作区 */
.action-dock {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 26rpx;
  background: #fff;
  padding: 28rpx;
  border: 1rpx solid #e2eae5;
  border-radius: 24rpx;
  margin: 44rpx 0 0;
}
.action-status {
  display: flex;
  align-items: center;
  gap: 16rpx;
  color: #8bb198;
}
.action-status-body { flex: 1; min-width: 0; }
.action-status-title {
  font-size: calc(28rpx * var(--qsw-text-scale, 1));
  display: block;
  color: #6e987d;
  font-weight: 500;
}
.action-status-desc {
  font-size: calc(22rpx * var(--qsw-text-scale, 1));
  display: block;
  margin-top: 10rpx;
  color: #a0b3a5;
  line-height: 1.8;
}
.action-buttons { display: flex; gap: 20rpx; }
.action-buttons > .secondary-button, .action-buttons > .primary-button { flex: 1; }
.action-dock .primary-button,
.action-dock > .secondary-button { min-width: 0; }

/* 弹窗 */
.modal-lead {
  font-size: calc(28rpx * var(--qsw-text-scale, 1));
  color: #8a9f8f;
  line-height: 1.95;
  margin: 30rpx 0;
}
.compact-notice { margin: 30rpx 0; align-items: center; }
.compact-notice .notice-text { flex: 1; font-size: calc(26rpx * var(--qsw-text-scale, 1)); line-height: 1.8; color: #2c6b58; }
.modal-actions { display: flex; gap: 20rpx; margin-top: 42rpx; }
.modal-actions > .secondary-button, .modal-actions > .primary-button { flex: 1; }
</style>
