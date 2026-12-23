<script setup lang="ts">
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import {
  ensureResidentSession,
  hasResidentToken,
  ResidentApiError,
  updateResidentProfile,
  uploadResidentImage,
} from '../../../api/http'
import type { ResidentProfile } from '../../../api/http'
import AuthLoginModal from '../../components/AuthLoginModal.vue'
import { promptLogin } from '../../store/auth-prompt'
import { largeText } from '../../store/text-mode'
import { useCommunity } from '../../store/community'

const { state, refreshCommunity } = useCommunity()
const profile = ref<ResidentProfile | null>(null)
const nickname = ref('')
const avatarUrl = ref('')
const pendingAvatarPath = ref('')
const loadingProfile = ref(false)
const submitting = ref(false)
const statusText = ref('')
let autoPromptShown = false

const isLoggedIn = computed(() => Boolean(profile.value?.id && hasResidentToken()))
const displayPhone = computed(() => maskPhone(profile.value?.phone))
const displayName = computed(() => nickname.value || profile.value?.nickname || '社区居民')

onShow(() => {
  if (!hasResidentToken()) {
    clearProfileForm()
    statusText.value = ''
    if (!autoPromptShown) {
      autoPromptShown = true
      void requestLogin('登录后可修改微信头像、昵称并查看绑定手机号')
    }
    return
  }
  void loadProfile()
})

function setProfile(next: ResidentProfile) {
  profile.value = next
  nickname.value = next.nickname
  avatarUrl.value = next.avatarUrl || ''
}

function clearProfileForm() {
  profile.value = null
  nickname.value = ''
  avatarUrl.value = ''
  pendingAvatarPath.value = ''
}

async function loadProfile() {
  if (!hasResidentToken()) {
    clearProfileForm()
    statusText.value = ''
    return
  }

  if (state.resident?.id) {
    setProfile({
      id: state.resident.id,
      nickname: state.resident.nickname,
      avatarUrl: state.resident.avatarUrl,
      phone: state.resident.phone ?? null,
    })
  }

  loadingProfile.value = true
  try {
    const { resident } = await ensureResidentSession()
    setProfile(resident)
    statusText.value = ''
  } catch (error) {
    if (error instanceof ResidentApiError && error.status === 401) {
      clearProfileForm()
      statusText.value = ''
      void requestLogin('登录状态已失效，请重新授权手机号后继续')
    } else {
      statusText.value = error instanceof Error ? error.message : '居民资料加载失败'
    }
  } finally {
    loadingProfile.value = false
  }
}

function requestLogin(reason = '登录后可继续完善个人资料') {
  return promptLogin({
    reason,
    onSuccess: async () => {
      await loadProfile()
    },
  })
}

function onAvatarTap() {
  if (isLoggedIn.value) return
  void requestLogin('登录后可选择并保存您的微信头像')
}

function onChooseAvatar(event: any) {
  const path = String(event?.detail?.avatarUrl || '')
  if (!path) return
  avatarUrl.value = path
  pendingAvatarPath.value = path
  statusText.value = '头像已选择，点击保存后生效'
}

async function saveProfile() {
  if (!isLoggedIn.value) {
    await promptLogin({
      reason: '登录后可保存头像和昵称，首次登录将自动建立社区账号',
      onSuccess: () => saveProfile(),
    })
    return
  }

  const nextNickname = nickname.value.trim()
  if (!nextNickname) {
    toast('请输入昵称')
    return
  }
  if (!pendingAvatarPath.value && nextNickname === profile.value?.nickname) {
    toast('资料没有变化')
    return
  }

  submitting.value = true
  statusText.value = '正在保存资料…'
  try {
    const nextAvatarUrl = pendingAvatarPath.value
      ? await uploadResidentImage(pendingAvatarPath.value)
      : profile.value?.avatarUrl || undefined
    const updated = await updateResidentProfile({
      nickname: nextNickname,
      ...(nextAvatarUrl ? { avatarUrl: nextAvatarUrl } : {}),
    })
    setProfile(updated)
    pendingAvatarPath.value = ''
    await refreshCommunity()
    statusText.value = '个人资料已保存'
    toast('保存成功', 'success')
  } catch (error) {
    if (error instanceof ResidentApiError && error.status === 401) {
      clearProfileForm()
      statusText.value = ''
      void requestLogin('登录状态已失效，请重新授权手机号后继续保存')
    } else {
      statusText.value = error instanceof Error ? error.message : '资料保存失败'
      toast(statusText.value)
    }
  } finally {
    submitting.value = false
  }
}

function maskPhone(phone?: string | null) {
  const value = String(phone || '')
  if (/^1\d{10}$/.test(value)) return `${value.slice(0, 3)} **** ${value.slice(7)}`
  return value || (hasResidentToken() ? '未绑定' : '登录后显示')
}

function toast(title: string, icon: 'none' | 'success' = 'none') {
  uni.showToast({ title, icon, duration: 2200 })
}
</script>

<template>
  <view :class="{ 'qsw-large-text': largeText }" class="profile-detail-page">
    <view class="profile-hero">
      <button
        v-if="isLoggedIn"
        class="avatar-button"
        open-type="chooseAvatar"
        @chooseavatar="onChooseAvatar"
      >
        <image v-if="avatarUrl" class="avatar-image" :src="avatarUrl" mode="aspectFill" />
        <view v-else class="avatar-empty"><text class="avatar-placeholder">清</text></view>
        <view class="avatar-edit"><up-icon name="camera" :size="15" color="#fff" /></view>
      </button>
      <button v-else class="avatar-button" @click="onAvatarTap">
        <view class="avatar-empty"><text class="avatar-placeholder">清</text></view>
        <view class="avatar-edit"><up-icon name="camera" :size="15" color="#fff" /></view>
      </button>
      <view class="hero-copy">
        <view class="hero-name">{{ displayName }}</view>
        <view class="hero-badge" :class="{ muted: !isLoggedIn }">
          {{ isLoggedIn ? '微信手机号已验证' : '登录后可完善个人资料' }}
        </view>
      </view>
    </view>

    <view class="form-card">
      <view class="field">
        <text class="field-label">头像</text>
        <view class="field-value avatar-hint" @click="onAvatarTap">
          {{ isLoggedIn ? '点击上方头像，使用微信头像' : '登录后可使用微信头像' }}
        </view>
      </view>
      <view class="field field-column">
        <text class="field-label">昵称</text>
        <input
          v-if="isLoggedIn"
          v-model="nickname"
          class="nickname-input"
          type="nickname"
          maxlength="30"
          placeholder="点击输入，可使用微信昵称"
          placeholder-class="input-placeholder"
        />
        <view v-else class="guest-value" @click="onAvatarTap">登录后修改昵称</view>
      </view>
      <view class="field">
        <text class="field-label">手机号</text>
        <text class="phone-value">{{ displayPhone }}</text>
      </view>
    </view>

    <view class="save-panel">
      <button
        class="save-button"
        :loading="submitting || loadingProfile"
        :disabled="submitting || loadingProfile"
        @click="saveProfile"
      >
        {{ isLoggedIn ? '保存资料' : '登录并完善资料' }}
      </button>
      <view class="privacy-copy">
        {{ isLoggedIn ? '修改昵称或头像不会改变已绑定的微信身份与手机号。' : '登录时将使用微信官方手机号授权，取消授权不会创建账号。' }}
      </view>
    </view>

    <view v-if="statusText" class="status-text">{{ statusText }}</view>
    <AuthLoginModal />
  </view>
</template>

<style scoped>
.profile-detail-page { min-height: 100vh; padding: 28rpx; background: #f7faf9; }
.profile-hero { display: flex; align-items: center; gap: 30rpx; padding: 42rpx 34rpx; color: #fff; border-radius: 28rpx; background: linear-gradient(135deg, #168773, #0f6e5c); box-shadow: 0 10rpx 30rpx rgba(22, 135, 115, 0.18); }
.avatar-button { position: relative; width: 144rpx; height: 144rpx; padding: 0; margin: 0; flex-shrink: 0; line-height: 1; border: 0; border-radius: 50%; background: transparent; overflow: visible; }
.avatar-button::after { display: none; }
.avatar-image, .avatar-empty { width: 144rpx; height: 144rpx; border-radius: 50%; background: #fff; display: flex; align-items: center; justify-content: center; }
.avatar-placeholder { color: #168773; font-size: calc(52rpx * var(--qsw-text-scale, 1)); font-weight: 750; line-height: 1; }
.avatar-edit { position: absolute; right: -4rpx; bottom: 2rpx; width: 46rpx; height: 46rpx; border: 4rpx solid #168773; border-radius: 50%; background: #253c39; display: flex; align-items: center; justify-content: center; }
.hero-copy { flex: 1; min-width: 0; }
.hero-name { font-size: calc(40rpx * var(--qsw-text-scale, 1)); font-weight: 750; line-height: 1.35; word-break: break-all; }
.hero-badge { display: inline-flex; margin-top: 14rpx; padding: 7rpx 18rpx; border-radius: 999rpx; color: #eafff9; background: rgba(255,255,255,0.18); font-size: calc(22rpx * var(--qsw-text-scale, 1)); }
.hero-badge.muted { color: rgba(255,255,255,0.82); }
.form-card, .save-panel { margin-top: 22rpx; padding: 10rpx 28rpx; border-radius: 24rpx; background: #fff; box-shadow: 0 5rpx 20rpx rgba(37,60,57,0.05); }
.field { min-height: 108rpx; display: flex; align-items: center; gap: 24rpx; border-bottom: 1rpx solid #edf2ef; }
.field:last-child { border-bottom: 0; }
.field-column { align-items: stretch; flex-direction: column; justify-content: center; gap: 10rpx; padding: 22rpx 0; }
.field-label { width: 100rpx; flex-shrink: 0; color: #435a54; font-size: calc(27rpx * var(--qsw-text-scale, 1)); font-weight: 600; }
.field-value { flex: 1; text-align: right; color: #81918d; font-size: calc(24rpx * var(--qsw-text-scale, 1)); }
.nickname-input { width: 100%; height: 64rpx; line-height: 64rpx; font-size: calc(30rpx * var(--qsw-text-scale, 1)); color: #253c39; }
.guest-value { height: 64rpx; line-height: 64rpx; color: #a8b5b1; font-size: calc(28rpx * var(--qsw-text-scale, 1)); }
.input-placeholder { color: #a8b5b1; }
.phone-value { margin-left: auto; color: #168773; font-weight: 650; font-size: calc(28rpx * var(--qsw-text-scale, 1)); }
.save-panel { padding: 30rpx 28rpx; }
.save-button { width: 100%; height: 92rpx; margin: 0; padding: 0 24rpx; border: 0; border-radius: 18rpx; color: #fff; background: #168773; font-size: calc(29rpx * var(--qsw-text-scale, 1)); font-weight: 700; line-height: 92rpx; }
.save-button::after { display: none; }
.save-button[disabled] { opacity: 0.65; }
.privacy-copy { margin-top: 16rpx; color: #94a39f; font-size: calc(22rpx * var(--qsw-text-scale, 1)); line-height: 1.65; text-align: center; }
.status-text { margin: 22rpx 8rpx 0; color: #71837e; font-size: calc(24rpx * var(--qsw-text-scale, 1)); text-align: center; line-height: 1.6; }
</style>
