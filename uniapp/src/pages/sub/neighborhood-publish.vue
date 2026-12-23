<script setup lang="ts">
import AuthLoginModal from '../../components/AuthLoginModal.vue'
import { largeText } from '../../store/text-mode'
import { ref, computed } from 'vue'
import { useCommunity } from '../../store/community'

const { publishPost } = useCommunity()
const content = ref('')
const uploadedImage = ref<string | undefined>(undefined)
const error = ref<string | null>(null)
const done = ref(false)

const canSubmit = computed(() => !!content.value.trim() && !!uploadedImage.value)

function chooseImage() {
  uni.chooseImage({
    count: 1,
    success: (res: any) => {
      const path = res?.tempFilePaths?.[0]
      if (!path) return
      uploadedImage.value = path
      error.value = null
    },
  })
}

async function submit() {
  if (!canSubmit.value) return
  const result = await publishPost(content.value, uploadedImage.value)
  if (result.needLogin) return
  if (result.ok) {
    error.value = null
    done.value = true
  } else {
    error.value = result.message
  }
}

function resetCompose() {
  content.value = ''
  uploadedImage.value = undefined
  done.value = false
}

function goNeighborhood() {
  uni.switchTab({ url: '/pages/neighborhood/neighborhood' })
}
</script>

<template>
  <view :class="{ 'qsw-large-text': largeText }" class="community-page publish-page">
    <template v-if="done">
      <view class="publish-done">
        <view class="done-icon">
          <up-icon name="checkmark" :size="28" ></up-icon>
        </view>
        <view class="done-title">动态已发布</view>
        <view class="done-text">
          <view>已发布到邻里动态，</view>
          <view>邻里们可以在信息流中看到啦。</view>
        </view>
        <view class="done-actions">
          <view class="primary-button full" @click="goNeighborhood">返回邻里动态</view>
          <view class="text-button" @click="resetCompose">再发一条</view>
        </view>
      </view>
    </template>

    <template v-else>
      <view class="publish-form">
        <view class="compose-head">
          <view class="compose-avatar">
            <up-icon name="edit-pen" :size="17" ></up-icon>
          </view>
          <textarea
            class="compose-input compose-input-lg"
            v-model="content"
            :maxlength="300"
            placeholder="今天社区发生了什么？和大家分享一下吧…"
          />
        </view>
        <view class="counter-row">{{ content.length }}/300</view>

        <view class="compose-image-title">上传配图（单张）</view>
        <view class="compose-images compose-images-flat">
          <view class="compose-thumb compose-thumb-lg" @click="chooseImage">
            <image v-if="uploadedImage" class="compose-thumb-img" :src="uploadedImage" mode="aspectFill" />
            <view v-else class="compose-thumb-empty">
              <up-icon name="photo" :size="17" ></up-icon>
              <text>上传图片</text>
            </view>
          </view>
        </view>
        <view class="compose-hint">发布动态需上传一张配图</view>

        <view v-if="error" class="error-message">
          <up-icon name="close" :size="16" ></up-icon>
          <text class="error-text">{{ error }}</text>
        </view>

        <view class="publish-submit">
          <view
            class="primary-button full"
            :class="canSubmit ? '' : 'is-disabled'"
            @click="submit"
          >
            发布动态
          </view>
        </view>
      </view>
    </template>
  </view>
    <AuthLoginModal />
</template>

<style scoped>
.publish-page { padding: 28rpx 28rpx 100rpx; }

.publish-form {
  background: #fff;
  border: 1rpx solid #e7eeea;
  border-radius: 24rpx;
  padding: 30rpx;
}

.compose-head {
  display: flex;
  gap: 20rpx;
  align-items: flex-start;
}
.compose-avatar {
  width: 68rpx;
  height: 68rpx;
  border-radius: 50%;
  background: #e5f3e9;
  color: #3d9476;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.compose-input {
  flex: 1;
  min-width: 0;
  border: none;
  background: #f6f9f7;
  border-radius: 20rpx;
  padding: 24rpx 28rpx;
  font-size: calc(29rpx * var(--qsw-text-scale, 1));
  line-height: 1.85;
  color: #253c39;
  min-height: 264rpx;
  width: 100%;
  box-sizing: border-box;
}

.counter-row {
  display: flex;
  justify-content: flex-end;
  font-size: calc(24rpx * var(--qsw-text-scale, 1));
  color: #9aada2;
  margin-top: 16rpx;
}

.compose-image-title {
  font-size: calc(26rpx * var(--qsw-text-scale, 1));
  font-weight: 600;
  color: #7d9089;
  margin: 32rpx 0 16rpx;
}
.compose-images {
  display: flex;
  align-items: flex-start;
  gap: 18rpx;
}
.compose-thumb {
  width: 132rpx;
  height: 112rpx;
  border-radius: 16rpx;
  overflow: hidden;
  border: 3rpx solid transparent;
  background: #f2f6f3;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #90a199;
  font-size: calc(22rpx * var(--qsw-text-scale, 1));
  box-sizing: border-box;
}
.compose-thumb-img {
  width: 100%;
  height: 100%;
  display: block;
}
.compose-thumb-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4rpx;
}

.compose-hint {
  display: flex;
  align-items: center;
  gap: 10rpx;
  font-size: calc(24rpx * var(--qsw-text-scale, 1));
  color: #93a49b;
  margin-top: 16rpx;
}

.error-message {
  display: flex;
  align-items: center;
  gap: 16rpx;
  background: #fbeceb;
  color: #b9524a;
  border-radius: 18rpx;
  padding: 22rpx 26rpx;
  font-size: calc(28rpx * var(--qsw-text-scale, 1));
  margin-top: 28rpx;
}
.error-text { flex: 1; line-height: 1.6; }

.publish-submit {
  margin-top: 32rpx;
  display: flex;
  flex-direction: column;
  gap: 18rpx;
}
.full { width: 100%; }
.is-disabled { opacity: 0.45; }
.text-button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding: 16rpx 0;
  color: #8c9e93;
  font-size: calc(26rpx * var(--qsw-text-scale, 1));
}

.publish-done {
  background: #fff;
  border: 1rpx solid #e3efe8;
  border-radius: 28rpx;
  padding: 60rpx 40rpx 44rpx;
  text-align: center;
}
.done-icon {
  width: 108rpx;
  height: 108rpx;
  border-radius: 50%;
  background: #e8f4ec;
  color: #3f9e78;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 28rpx;
}
.done-title { font-size: calc(36rpx * var(--qsw-text-scale, 1)); font-weight: 650; color: #253c39; margin-bottom: 16rpx; }
.done-text { font-size: calc(27rpx * var(--qsw-text-scale, 1)); line-height: 1.8; color: #83958b; margin-bottom: 36rpx; }
.done-actions { display: flex; flex-direction: column; gap: 18rpx; }
</style>
