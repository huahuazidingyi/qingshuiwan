<script setup lang="ts">
import AuthLoginModal from '../../components/AuthLoginModal.vue'
import { largeText } from '../../store/text-mode'
import { ref, reactive, computed } from 'vue'
import { useCommunity } from '../../store/community'

type NeedCategory = '助餐' | '助医' | '家电维修' | '其他帮扶'
const categoryOptions: NeedCategory[] = ['助餐', '助医', '家电维修', '其他帮扶']

const { publishNeed } = useCommunity()
const error = ref<string | null>(null)
const done = ref(false)
const form = reactive({
  category: '助餐' as NeedCategory,
  title: '',
  description: '',
  expectTime: '',
})

const categoryIndex = computed(() => Math.max(0, categoryOptions.indexOf(form.category)))

function onCategoryChange(e: any) {
  const index = Number(e?.detail?.value)
  form.category = categoryOptions[index] || categoryOptions[0]
}

async function submit() {
  const result = await publishNeed({
    category: form.category,
    title: form.title,
    description: form.description,
    expectTime: form.expectTime,
    points: 0,
  })
  if (result.needLogin) return
  if (result.ok) {
    error.value = null
    done.value = true
  } else {
    error.value = result.message
  }
}

function resetForm() {
  form.category = '助餐'
  form.title = ''
  form.description = ''
  form.expectTime = ''
  done.value = false
  error.value = null
}

function goCare() {
  uni.switchTab({ url: '/pages/care/care' })
}
</script>

<template>
  <view :class="{ 'qsw-large-text': largeText }" class="community-page publish-page">
    <template v-if="done">
      <view class="publish-done">
        <view class="done-icon">
          <up-icon name="checkmark" :size="28" ></up-icon>
        </view>
        <view class="done-title">需求已提交</view>
        <view class="done-text">
          <view>社区工作人员审核通过并核定积分后，需求将对邻里公开，</view>
          <view>志愿者即可响应接单。</view>
        </view>
        <view class="done-actions">
          <view class="primary-button full" @click="goCare">返回需求列表</view>
          <view class="text-button" @click="resetForm">再发布一条</view>
        </view>
      </view>
    </template>

    <template v-else>
      <view class="publish-intro">
        <view class="intro-icon">
          <up-icon name="heart-fill" :size="19" ></up-icon>
        </view>
        <view class="intro-body">
          <view class="intro-title">有需要，邻里来搭把手</view>
          <view class="intro-text">填写需求信息，社区审核通过并核定积分后由志愿者响应，服务完成后发放积分。</view>
        </view>
      </view>

      <view class="publish-form">
        <view class="form-stack">
          <view class="form-field">
            <view class="form-label">
              <text>需求类型</text><text class="req">*</text>
            </view>
            <picker mode="selector" :range="categoryOptions" :value="categoryIndex" @change="onCategoryChange">
              <view class="select-box">
                <text class="select-value">{{ form.category }}</text>
                <view class="select-arrow"><up-icon name="arrow-right" :size="14" ></up-icon></view>
              </view>
            </picker>
          </view>

          <view class="form-field">
            <view class="form-label">
              <text>需求标题</text><text class="req">*</text>
            </view>
            <input
              class="form-input"
              v-model="form.title"
              :maxlength="40"
              placeholder="例如：为独居母亲预约助餐"
            />
            <view class="counter-row">{{ form.title.length }}/40</view>
          </view>

          <view class="form-field">
            <view class="form-label">
              <text>需求说明</text>
            </view>
            <textarea
              class="form-textarea"
              v-model="form.description"
              :maxlength="200"
              placeholder="补充说明具体情况，方便志愿者提前准备"
            />
            <view class="counter-row">{{ form.description.length }}/200</view>
          </view>

          <view class="form-field">
            <view class="form-label">
              <text>期望时间</text><text class="req">*</text>
            </view>
            <input
              class="form-input"
              v-model="form.expectTime"
              placeholder="例如：2026-10-27 工作日上午"
            />
          </view>

          <view v-if="error" class="error-message">
            <up-icon name="close" :size="16" ></up-icon>
            <text class="error-text">{{ error }}</text>
          </view>

          <view class="publish-submit">
            <view class="primary-button full" @click="submit">提交需求</view>
            <view class="text-button" @click="goCare">取消，返回列表</view>
          </view>
        </view>
      </view>
    </template>
  </view>
    <AuthLoginModal />
</template>

<style scoped>
.publish-page { padding: 28rpx 28rpx 100rpx; }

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
  height: 300rpx;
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

.publish-submit {
  margin-top: 4rpx;
  display: flex;
  flex-direction: column;
  gap: 18rpx;
}
.full { width: 100%; }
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
