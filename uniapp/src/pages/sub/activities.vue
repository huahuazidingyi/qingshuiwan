<script setup lang="ts">
import AuthLoginModal from '../../components/AuthLoginModal.vue'
import { largeText } from '../../store/text-mode'
import { onShow } from '@dcloudio/uni-app'
import { ref, computed } from 'vue'
import { useCommunity } from '../../store/community'
import Modal from '../../components/Modal.vue'

type ActivityTab = 'ongoing' | 'past'

const { state, activities, signupActivity } = useCommunity()
onShow(() => { uni.$emit('qsw:community-refresh') })
const tab = ref<ActivityTab>('ongoing')
const flash = ref<{ ok: boolean; text: string } | null>(null)
const signupFor = ref<string | null>(null)
const signupNote = ref('')

function isPast(a: any): boolean {
  return a?.status === '已结束'
}
function cost(a: any): number {
  return Number(a?.costPoints ?? 0)
}
function reward(a: any): number {
  return Number(a?.points ?? 0)
}
function isSigned(a: any): boolean {
  return !!a && state.activitySignups.includes(a.id)
}
function remaining(a: any): number {
  return Math.max(0, Number(a?.quota ?? 0) - Number(a?.enrolled ?? 0))
}
function joined(a: any): number {
  return Math.min(Number(a?.quota ?? 0), Number(a?.enrolled ?? 0))
}
function pointsLabel(a: any): string {
  return cost(a) > 0 ? `需 ${a.costPoints} 积分报名` : `+${a.points} 积分`
}
function quotaLabel(a: any): string {
  return isPast(a) ? `参与 ${joined(a)} / ${a.quota}` : `剩余 ${remaining(a)} / ${a.quota}`
}
function signupLabel(a: any): string {
  return isSigned(a) ? '已报名' : remaining(a) <= 0 ? '名额已满' : '立即报名'
}
function signupDisabled(a: any): boolean {
  return isSigned(a) || remaining(a) <= 0
}

const signupTarget = computed<any>(() => activities.value.find((item: any) => item.id === signupFor.value))
const ongoing = computed<any[]>(() => activities.value.filter((item: any) => item.status !== '已结束'))
const past = computed<any[]>(() => activities.value.filter((item: any) => item.status === '已结束'))
const visible = computed<any[]>(() => (tab.value === 'ongoing' ? ongoing.value : past.value))
const signupTitle = computed(() => `报名活动 · ${signupTarget.value?.title ?? ''}`)
const cannotAfford = computed(() => cost(signupTarget.value) > state.balance)

function switchTab(next: ActivityTab) {
  tab.value = next
  flash.value = null
}
function closeSignup() {
  signupFor.value = null
  signupNote.value = ''
}
function openSignup(a: any) {
  if (isPast(a) || signupDisabled(a)) return
  signupNote.value = ''
  signupFor.value = a.id
}
async function confirmSignup() {
  if (!signupFor.value) return
  if (cannotAfford.value) return
  const result = await signupActivity(signupFor.value, signupNote.value)
  if (result.needLogin) return
  flash.value = { ok: result.ok, text: result.message }
  if (result.ok) closeSignup()
}
function goDetail(id: string) {
  uni.navigateTo({ url: `/pages/sub/activity-detail?id=${id}` })
}
</script>

<template>
  <view :class="{ 'qsw-large-text': largeText }" class="community-page activities-page">
    <view class="activity-tabs" aria-label="活动分类">
      <view class="tab" :class="tab === 'ongoing' ? 'active' : ''" @click="switchTab('ongoing')">进行中</view>
      <view class="tab" :class="tab === 'past' ? 'active' : ''" @click="switchTab('past')">过往活动</view>
    </view>

    <view class="page-lead">志愿同行、文化共庆，一起把日子过热闹</view>

    <view v-if="flash" class="flash-bar" :class="flash.ok ? 'is-ok' : 'is-err'">
      <up-icon :name="flash.ok ? 'checkmark' : 'close'" :size="16" ></up-icon>
      <text class="flash-text">{{ flash.text }}</text>
    </view>

    <view v-if="visible.length === 0" class="activity-past-empty">
      {{ tab === 'ongoing' ? '当前没有进行中的活动，敬请期待。' : '暂无过往活动，精彩回顾将在这里呈现。' }}
    </view>

    <view v-else class="activity-list">
      <view v-for="activity in visible" :key="activity.id" class="activity-card">
        <image v-if="activity.image" class="activity-cover" :src="activity.image" mode="aspectFill" :alt="`${activity.title}活动图`" />
        <view class="activity-body">
          <view class="activity-tags">
            <text class="tag" :class="activity.type === '志愿活动' ? 'tag-green' : 'tag-blue'">{{ activity.type }}</text>
            <text class="status-pill" :class="activity.status === '报名中' ? 'is-processing' : ''">{{ activity.status }}</text>
            <text v-if="isSigned(activity) && !isPast(activity)" class="status-pill is-complete">已报名</text>
          </view>
          <view class="activity-title">{{ activity.title }}</view>
          <view class="muted activity-desc">{{ activity.description }}</view>
          <view class="activity-meta">
            <text class="meta-item"><up-icon name="calendar" :size="13" ></up-icon>{{ activity.date }}</text>
            <text class="meta-item"><up-icon name="map" :size="13" ></up-icon>{{ activity.location }}</text>
            <text class="meta-item"><up-icon name="account" :size="13" ></up-icon>{{ quotaLabel(activity) }}</text>
          </view>
          <view class="activity-footer">
            <text class="points-badge">{{ pointsLabel(activity) }}</text>
            <view class="activity-buttons">
              <view v-if="isPast(activity)" class="primary-button small" @click="goDetail(activity.id)">
                <up-icon name="photo" :size="15" ></up-icon>
                <text>活动影集</text>
              </view>
              <view
                v-else
                class="primary-button small"
                :class="signupDisabled(activity) ? 'is-disabled' : ''"
                @click="openSignup(activity)"
              >
                {{ signupLabel(activity) }}
              </view>
            </view>
          </view>
        </view>
      </view>
    </view>

    <Modal :open="!!signupFor" :title="signupTitle" @close="closeSignup">
      <view class="signup-form">
        <view v-if="cost(signupTarget) > 0 || reward(signupTarget) > 0" class="signup-points-hint">
          <text v-if="cost(signupTarget) > 0" class="is-cost">报名扣减 {{ signupTarget?.costPoints }} 积分</text>
          <text v-if="reward(signupTarget) > 0" class="is-earn">参与获得 {{ signupTarget?.points }} 积分</text>
          <text v-if="cannotAfford" class="is-warn">当前积分不足（余额 {{ state.balance }}）</text>
        </view>
        <view class="field">
          <text class="label">报名内容（选填）</text>
          <textarea
            class="textarea"
            v-model="signupNote"
            maxlength="150"
            placeholder="可填写参加人数、特殊需求等"
          />
        </view>
        <view class="modal-actions">
          <view class="secondary-button" @click="closeSignup">取消</view>
          <view class="primary-button" :class="cannotAfford ? 'is-disabled' : ''" @click="confirmSignup">确认报名</view>
        </view>
      </view>
    </Modal>
  </view>
    <AuthLoginModal />
</template>

<style scoped>
.community-page.activities-page { padding: 20rpx 28rpx 60rpx; }
.page-lead { font-size: calc(26rpx * var(--qsw-text-scale, 1)); color: #92a398; line-height: 1.7; margin: 0 0 30rpx; }

.flash-bar { display: flex; align-items: center; gap: 16rpx; border-radius: 18rpx; padding: 22rpx 26rpx; font-size: calc(27rpx * var(--qsw-text-scale, 1)); margin-bottom: 24rpx; }
.flash-bar.is-ok { background: #eaf5ee; color: #3f9e78; }
.flash-bar.is-err { background: #fbeceb; color: #b9524a; }
.flash-text { flex: 1; line-height: 1.6; }

.activity-past-empty { background: #fff; border: 1rpx dashed #dbe6df; border-radius: 24rpx; padding: 52rpx 32rpx; text-align: center; color: #93a59b; font-size: calc(27rpx * var(--qsw-text-scale, 1)); }

.activity-list { display: flex; flex-direction: column; gap: 28rpx; }
.activity-card { background: #fff; border: 1rpx solid #e7eeea; border-radius: 26rpx; overflow: hidden; }
.activity-cover { display: block; width: 100%; height: 280rpx; background: #eef2f0; }
.activity-body { padding: 26rpx 28rpx 28rpx; }
.activity-tags { display: flex; align-items: center; gap: 12rpx; margin-bottom: 16rpx; flex-wrap: wrap; }
.activity-title { font-size: calc(32rpx * var(--qsw-text-scale, 1)); font-weight: 600; color: #253c39; line-height: 1.4; margin-bottom: 10rpx; }
.activity-desc { font-size: calc(27rpx * var(--qsw-text-scale, 1)); line-height: 1.7; margin-bottom: 18rpx; }
.activity-meta { display: flex; flex-wrap: wrap; gap: 12rpx 24rpx; font-size: calc(25rpx * var(--qsw-text-scale, 1)); color: #8b9d94; margin-bottom: 24rpx; }
.activity-meta .meta-item { display: inline-flex; align-items: center; gap: 8rpx; }
.activity-footer { display: flex; align-items: center; justify-content: space-between; gap: 16rpx; }
.activity-buttons { display: flex; gap: 14rpx; }
.primary-button.small { padding: 14rpx 26rpx; border-radius: 14rpx; font-size: calc(26rpx * var(--qsw-text-scale, 1)); gap: 8rpx; }
.primary-button.is-disabled { opacity: 0.45; }

.signup-form { display: flex; flex-direction: column; gap: 24rpx; }
.signup-form .field { margin-bottom: 0; }
.signup-points-hint { display: flex; flex-wrap: wrap; gap: 12rpx 24rpx; padding: 20rpx 24rpx; border-radius: 20rpx; background: #f4f9f6; border: 1rpx solid #e0ede5; font-size: calc(26rpx * var(--qsw-text-scale, 1)); }
.signup-points-hint .is-cost { color: #c2613c; font-weight: 650; }
.signup-points-hint .is-earn { color: #2f6f59; font-weight: 650; }
.signup-points-hint .is-warn { color: #b4443c; font-weight: 650; }
.modal-actions { display: flex; gap: 20rpx; }
.modal-actions .secondary-button, .modal-actions .primary-button { flex: 1; }
</style>
