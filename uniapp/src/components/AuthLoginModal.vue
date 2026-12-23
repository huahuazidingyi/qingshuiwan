<script setup lang="ts">
import { ref, watch } from 'vue'
import { completeAuthPrompt, dismissAuthPrompt, authPromptReason, authPromptVisible } from '../store/auth-prompt'
import { loginResidentWithPhone } from '../../api/http'
import { refreshCommunity } from '../store/community'

const agreed = ref(false)
const submitting = ref(false)
const statusText = ref('')


watch(authPromptVisible, visible => {
  if (visible) statusText.value = ''
})

function close() {
  if (submitting.value) return
  dismissAuthPrompt()
}

async function handleGetPhoneNumber(event: any) {
  if (!agreed.value || submitting.value) return
  const detail = event?.detail || {}
  const phoneCode = String(detail.code || '').trim()
  if (!phoneCode) {
    const errMsg = String(detail.errMsg || '').trim()
    const normalized = errMsg.toLowerCase()
    console.warn('[AuthLoginModal] getPhoneNumber did not return a phone code', detail)
    if (normalized.includes('deny') || normalized.includes('cancel')) {
      statusText.value = '您已取消手机号授权，当前仍未登录'
    } else if (normalized.includes('no permission') || normalized.includes('privilege') || normalized.includes('certif') || normalized.includes('access denied') || normalized.includes('unauthorized')) {
      statusText.value = `当前小程序尚未完成微信认证，暂时不能获取手机号。${errMsg ? `微信返回：${errMsg}` : '请先在微信公众平台完成认证。'}`
    } else if (normalized.includes('privacy')) {
      statusText.value = `请先同意小程序隐私保护指引后重试。${errMsg ? `微信返回：${errMsg}` : ''}`
    } else if (errMsg) {
      statusText.value = `微信手机号授权失败：${errMsg}`
    } else {
      statusText.value = '微信未返回手机号授权凭证，请重试'
    }
    return
  }

  submitting.value = true
  statusText.value = '正在向微信核验手机号…'
  try {
    await loginResidentWithPhone({ phoneCode })
    await refreshCommunity()
    await completeAuthPrompt()
  } catch (error) {
    statusText.value = error instanceof Error ? error.message : '手机号授权登录失败，请重试'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <view
    v-if="authPromptVisible"
    class="auth-login-mask"
    @touchmove.stop.prevent
    @click.self="close"
  >
    <view class="auth-login-card" @click.stop>
      <button class="auth-login-close" :disabled="submitting" @click="close">
        <up-icon name="close" :size="18" color="#71837e" />
      </button>

      <image class="auth-login-logo" src="/static/img/logo.png" mode="aspectFill" />
      <view class="auth-login-title">登录清水湾社区</view>
      <view class="auth-login-copy">{{ authPromptReason }}</view>

      <view class="auth-login-benefits">
        <view class="auth-login-benefit">
          <view class="auth-login-benefit-icon"><up-icon name="phone" :size="19" color="#168773" /></view>
          <view>
            <text class="auth-login-benefit-title">手机号快捷登录</text>
            <text class="auth-login-benefit-desc">微信官方授权，无需输入验证码</text>
          </view>
        </view>
      </view>

      <view class="auth-login-agreement" @click="agreed = !agreed">
        <view class="auth-login-checkbox" :class="{ checked: agreed }">
          <up-icon v-if="agreed" name="checkmark" :size="13" color="#fff" />
        </view>
        <text>我已阅读并同意《用户协议》和《隐私政策》</text>
      </view>

      <button
        class="auth-login-primary"
        open-type="getPhoneNumber"
        :loading="submitting"
        :disabled="!agreed || submitting"
        @getphonenumber="handleGetPhoneNumber"
      >
        {{ submitting ? '正在登录…' : '立即登录' }}
      </button>
      <button class="auth-login-later" :disabled="submitting" @click="close">稍后登录</button>
      <view v-if="statusText" class="auth-login-status">{{ statusText }}</view>
    </view>
  </view>
</template>

<style scoped>
.auth-login-mask {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 42rpx;
  background: rgba(11, 31, 26, 0.52);
  backdrop-filter: blur(3px);
}
.auth-login-card {
  position: relative;
  width: 100%;
  max-width: 650rpx;
  padding: 42rpx 38rpx 32rpx;
  border-radius: 30rpx;
  background: #fff;
  box-shadow: 0 24rpx 70rpx rgba(7, 39, 31, 0.24);
  text-align: center;
}
.auth-login-close {
  position: absolute;
  top: 20rpx;
  right: 20rpx;
  width: 52rpx;
  height: 52rpx;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: #f2f6f4;
  line-height: 52rpx;
}
.auth-login-close::after, .auth-login-primary::after, .auth-login-later::after { display: none; }
.auth-login-logo {
  width: 108rpx;
  height: 108rpx;
  border: 6rpx solid #e5f3ee;
  border-radius: 50%;
  background: #fff;
}
.auth-login-title {
  margin-top: 18rpx;
  color: #253c39;
  font-size: calc(36rpx * var(--qsw-text-scale, 1));
  font-weight: 750;
  line-height: 1.35;
}
.auth-login-copy {
  margin-top: 10rpx;
  color: #71837e;
  font-size: calc(25rpx * var(--qsw-text-scale, 1));
  line-height: 1.6;
}
.auth-login-benefits {
  margin-top: 28rpx;
  padding: 8rpx 22rpx;
  border-radius: 20rpx;
  background: #f5faf8;
  text-align: left;
}
.auth-login-benefit {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 16rpx 0;
}
.auth-login-benefit + .auth-login-benefit { border-top: 1rpx solid #e1ede8; }
.auth-login-benefit-icon {
  width: 58rpx;
  height: 58rpx;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 18rpx;
  background: #e2f2ec;
}
.auth-login-benefit-title {
  display: block;
  color: #2c423d;
  font-size: calc(26rpx * var(--qsw-text-scale, 1));
  font-weight: 650;
}
.auth-login-benefit-desc {
  display: block;
  margin-top: 3rpx;
  color: #81918d;
  font-size: calc(22rpx * var(--qsw-text-scale, 1));
}
.auth-login-devnotice {
  margin-top: 18rpx;
  padding: 14rpx 18rpx;
  border: 1rpx solid #f0d7a8;
  border-radius: 14rpx;
  color: #8a6423;
  background: #fff9ea;
  font-size: calc(22rpx * var(--qsw-text-scale, 1));
  line-height: 1.5;
}
.auth-login-agreement {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10rpx;
  margin: 24rpx 0 20rpx;
  color: #71837e;
  font-size: calc(22rpx * var(--qsw-text-scale, 1));
  line-height: 1.5;
}
.auth-login-checkbox {
  width: 30rpx;
  height: 30rpx;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2rpx solid #b8c7c1;
  border-radius: 7rpx;
  background: #fff;
}
.auth-login-checkbox.checked { border-color: #168773; background: #168773; }
.auth-login-primary {
  width: 100%;
  height: 88rpx;
  margin: 0;
  padding: 0 24rpx;
  border: 0;
  border-radius: 18rpx;
  color: #fff;
  background: linear-gradient(135deg, #168773, #0f745f);
  font-size: calc(29rpx * var(--qsw-text-scale, 1));
  font-weight: 700;
  line-height: 88rpx;
  box-shadow: 0 10rpx 24rpx rgba(22, 135, 115, 0.22);
}
.auth-login-primary[disabled] { color: #fff; opacity: 0.48; box-shadow: none; }
.auth-login-later {
  width: 100%;
  height: 76rpx;
  margin: 8rpx 0 0;
  padding: 0;
  border: 0;
  color: #81918d;
  background: transparent;
  font-size: calc(25rpx * var(--qsw-text-scale, 1));
  line-height: 76rpx;
}
.auth-login-status {
  margin-top: 4rpx;
  color: #c7594e;
  font-size: calc(23rpx * var(--qsw-text-scale, 1));
  line-height: 1.5;
}
</style>
