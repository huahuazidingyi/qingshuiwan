<script setup lang="ts">
import AuthLoginModal from '../../components/AuthLoginModal.vue'
import { largeText } from '../../store/text-mode'
import { ref, reactive, computed } from 'vue'
import { useCommunity } from '../../store/community'

const CATEGORIES = ['环境卫生', '设施维护', '社区服务', '邻里互助', '其他建议'] as const
type FeedbackCategory = (typeof CATEGORIES)[number]

const { submitFeedback } = useCommunity()
const error = ref<string | null>(null)
const done = ref(false)
const form = reactive({
  category: '环境卫生' as FeedbackCategory,
  title: '',
  content: '',
})

const categoryIndex = computed(() => Math.max(0, CATEGORIES.indexOf(form.category)))

function onCategoryChange(e: any) {
  const index = Number(e?.detail?.value)
  form.category = CATEGORIES[index] || CATEGORIES[0]
}

async function submit() {
  const result = await submitFeedback({
    category: form.category,
    title: form.title,
    content: form.content,
    contact: '',
    anonymous: false,
  })
  if (result.needLogin) return
  if (result.ok) {
    error.value = null
    done.value = true
  } else {
    error.value = result.message
  }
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
  <view :class="{ 'qsw-large-text': largeText }" class="community-page publish-page">
    <template v-if="done">
      <view class="publish-done">
        <view class="done-icon">
          <up-icon name="checkmark" :size="28" ></up-icon>
        </view>
        <view class="done-title">意见已投入意见箱</view>
        <view class="done-text">
          <view>感谢您的反馈，社区工作人员会逐条查看并回复，</view>
          <view>处理结果可在意见箱中查看。</view>
        </view>
        <view class="done-actions">
          <view class="primary-button full-width" @click="backToInbox">返回意见箱</view>
        </view>
      </view>
    </template>

    <template v-else>
      <view class="publish-intro">
        <view class="intro-icon">
          <up-icon name="edit-pen" :size="19" ></up-icon>
        </view>
        <view class="intro-body">
          <view class="intro-title">把您的想法告诉我们</view>
          <view class="intro-text">无论是环境、设施还是服务建议，都欢迎写下来，社区会认真对待。</view>
        </view>
      </view>

      <view class="publish-form">
        <view class="form-stack">
          <view class="form-field">
            <view class="form-label">
              <text>意见分类</text><text class="req">*</text>
            </view>
            <picker mode="selector" :range="CATEGORIES" :value="categoryIndex" @change="onCategoryChange">
              <view class="select-box">
                <text class="select-value">{{ form.category }}</text>
                <view class="select-arrow"><up-icon name="arrow-right" :size="14" ></up-icon></view>
              </view>
            </picker>
          </view>

          <view class="form-field">
            <view class="form-label">
              <text>意见标题</text><text class="req">*</text>
            </view>
            <input
              class="form-input"
              v-model="form.title"
              :maxlength="40"
              placeholder="一句话说清您的建议"
            />
            <view class="counter-row">{{ form.title.length }}/40</view>
          </view>

          <view class="form-field">
            <view class="form-label">
              <text>意见内容</text><text class="req">*</text>
            </view>
            <textarea
              class="form-textarea"
              v-model="form.content"
              :maxlength="500"
              placeholder="请详细描述您的意见或建议，方便社区了解和处理"
            />
            <view class="counter-row">{{ form.content.length }}/500</view>
          </view>

          <view v-if="error" class="error-message">
            <up-icon name="close" :size="16" ></up-icon>
            <text class="error-text">{{ error }}</text>
          </view>

          <view class="publish-submit">
            <view class="primary-button full-width" @click="submit">
              <up-icon name="checkmark" :size="16" ></up-icon>
              <text>投入意见箱</text>
            </view>
          </view>
        </view>
      </view>
    </template>
  </view>
    <AuthLoginModal />
</template>

<style scoped>
.publish-page { padding: 28rpx 28rpx 60rpx; }

.publish-intro {
  display: flex;
  gap: 20rpx;
  align-items: flex-start;
  background: #ecf5ed;
  border: 1rpx solid #e2eee4;
  border-radius: 24rpx;
  padding: 26rpx;
  margin-bottom: 32rpx;
}
.intro-icon {
  width: 68rpx;
  height: 68rpx;
  border-radius: 20rpx;
  background: #dceee1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #5f9678;
  flex-shrink: 0;
}
.intro-body { flex: 1; min-width: 0; }
.intro-title { font-size: calc(30rpx * var(--qsw-text-scale, 1)); font-weight: 650; color: #4a7b60; margin-bottom: 8rpx; }
.intro-text { font-size: calc(25rpx * var(--qsw-text-scale, 1)); line-height: 1.75; color: #7d9686; }

.publish-form {
  background: #fff;
  border: 1rpx solid #e7eeea;
  border-radius: 24rpx;
  padding: 30rpx;
}
.form-stack { display: flex; flex-direction: column; gap: 26rpx; }
.form-field { display: flex; flex-direction: column; gap: 12rpx; }
.form-label { font-size: calc(26rpx * var(--qsw-text-scale, 1)); color: #7d9089; font-weight: 600; }
.form-label .req { font-style: normal; color: #c06a5c; margin-left: 4rpx; }
.form-input,
.select-box {
  width: 100%;
  box-sizing: border-box;
  border: 1rpx solid #e2ebe5;
  border-radius: 16rpx;
  padding: 0 22rpx;
  height: 84rpx;
  line-height: 84rpx;
  font-size: calc(28rpx * var(--qsw-text-scale, 1));
  color: #253c39;
  background: #fbfdfc;
}
.form-textarea {
  width: 100%;
  box-sizing: border-box;
  border: 1rpx solid #e2ebe5;
  border-radius: 16rpx;
  padding: 18rpx 22rpx;
  height: 244rpx;
  font-size: calc(28rpx * var(--qsw-text-scale, 1));
  line-height: 1.75;
  color: #253c39;
  background: #fbfdfc;
}
.select-box { display: flex; align-items: center; justify-content: space-between; }
.select-value { color: #253c39; }
.select-arrow { display: inline-flex; transform: rotate(90deg); color: #81918d; }

.counter-row {
  display: flex;
  justify-content: flex-end;
  font-size: calc(24rpx * var(--qsw-text-scale, 1));
  color: #9aada2;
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
}
.error-text { flex: 1; line-height: 1.6; }

.publish-submit { margin-top: 4rpx; }
.full-width { width: 100%; }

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
