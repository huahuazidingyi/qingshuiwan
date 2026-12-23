<script setup lang="ts">
import AuthLoginModal from '../../components/AuthLoginModal.vue'
import { largeText } from '../../store/text-mode'
import PageTopInset from '../../components/PageTopInset.vue'
import { onShow } from '@dcloudio/uni-app'
import { ref, computed } from 'vue'
import { useCommunity } from '../../store/community'
import { hasResidentToken } from '../../../api/http'
import { promptLogin } from '../../store/auth-prompt'
import PageHeader from '../../components/PageHeader.vue'
import Modal from '../../components/Modal.vue'

const { state, respondNeed, completeNeed } = useCommunity()
onShow(() => { uni.$emit('qsw:community-refresh') })
const categories = ['全部', '助餐', '助医', '家电维修', '其他帮扶']
const statusLabel: any = { 待审核: '待审核', 待响应: '待响应', 处理中: '处理中', 已完成: '已完成', 已驳回: '已驳回', 已下架: '已下架' }
const activeCategory = ref('全部')
const flash = ref<{ ok: boolean; text: string } | null>(null)
const respondFor = ref<string | null>(null)
const completeFor = ref<string | null>(null)
const completeNote = ref('')
const completeImage = ref<string | undefined>()
const completeError = ref<string | null>(null)

const respondTarget = computed(() => state.needs.find((n: any) => n.id === respondFor.value))
const completeTarget = computed(() => state.needs.find((n: any) => n.id === completeFor.value))
const visibleNeeds = computed(() => state.needs.filter((n: any) => {
  if (n.status === '已驳回' || n.status === '已下架') return false
  if (n.status === '待审核' && n.requesterId !== state.residentId) return false
  return activeCategory.value === '全部' || n.category === activeCategory.value
}))
function statusClass(s: string) { return s === '已完成' ? 'is-complete' : s === '处理中' ? 'is-processing' : s === '待审核' ? 'is-pending' : '' }
function toast(r: any) {
  if (r.needLogin) return
  flash.value = { ok: r.ok, text: r.message }
  setTimeout(() => { flash.value = null }, 2500)
}
async function confirmRespond() {
  if (!respondFor.value) return
  const r = await respondNeed(respondFor.value)
  toast(r)
  if (r.ok) respondFor.value = null
}
function openComplete(id: string) { completeNote.value = ''; completeImage.value = undefined; completeError.value = null; completeFor.value = id }
function closeComplete() { completeFor.value = null; completeNote.value = ''; completeImage.value = undefined; completeError.value = null }
function chooseImage() {
  uni.chooseImage({ count: 1, success: (res: any) => { completeImage.value = res.tempFilePaths[0]; completeError.value = null } })
}
async function confirmComplete() {
  if (!completeFor.value) return
  const r = await completeNeed(completeFor.value, completeImage.value, completeNote.value)
  toast(r)
  if (r.ok) closeComplete()
}
function goPublish() {
  const action = () => uni.navigateTo({ url: '/pages/sub/care-publish' })
  if (hasResidentToken()) {
    action()
    return
  }
  void promptLogin({ reason: '登录后可发布服务需求并接受邻里响应', onSuccess: action })
}
</script>

<template>
  <view :class="{ 'qsw-large-text': largeText }" class="community-page care-page">
    <PageTopInset />
    <PageHeader title="乐龄服务" subtitle="助餐助医、家电维修，邻里互助在身边" />
    <view v-if="flash" class="hint-bar" :style="{ color: flash.ok ? '#168773' : '#c7594e' }"><up-icon :name="flash.ok ? 'checkmark' : 'warning'" :size="16" /> {{ flash.text }}</view>

    <view class="tabs care-tabs">
      <view v-for="c in categories" :key="c" class="tab" :class="activeCategory === c ? 'active' : ''" @click="activeCategory = c">{{ c }}</view>
    </view>

    <view v-if="!visibleNeeds.length" class="empty-state card care-empty">
      <view class="ic"><up-icon name="heart" color="#168773" :size="32" /></view>
      <view class="h3">暂无该分类需求</view>
      <view class="muted">换一个分类看看，或点击右下角按钮发布新需求。</view>
    </view>

    <view v-else class="need-list">
      <view v-for="need in visibleNeeds" :key="need.id" class="need-card card">
        <view class="need-head">
          <text class="tag" :class="need.category === '家电维修' ? 'tag-orange' : 'tag-green'">{{ need.category }}</text>
          <text class="status-pill" :class="statusClass(need.status)">{{ statusLabel[need.status] }}</text>
          <text class="points-badge">{{ need.status === '待审核' ? '积分待核定' : `+${need.points} 积分` }}</text>
        </view>
        <view class="h3" style="margin:12rpx 0 8rpx">{{ need.title }}</view>
        <view class="muted need-desc">{{ need.description }}</view>
        <view class="need-meta">
          <view v-if="need.expectTime" class="need-time"><up-icon name="clock" :size="14" /><text>{{ need.expectTime }}</text></view>
          <text>发布人：{{ need.requester }}</text>
          <text v-if="need.responder">响应人：{{ need.responder }}</text>
        </view>
        <view class="need-actions">
          <view v-if="need.status === '待响应'" class="primary-button" @click="respondFor = need.id">我来响应</view>
          <view v-if="need.status === '处理中'" class="primary-button" @click="openComplete(need.id)">标记完成</view>
          <text v-if="need.status === '已完成'" class="need-done">已完成并结算积分</text>
          <text v-if="need.status === '待审核'" class="need-note">待社区审核后公开</text>
        </view>
        <view v-if="need.status === '已完成' && (need.completionNote || need.completionImage)" class="need-completion">
          <view v-if="need.completionNote" class="body-copy">{{ need.completionNote }}</view>
          <image v-if="need.completionImage" :src="need.completionImage" mode="widthFix" style="width:100%;border-radius:12rpx;margin-top:12rpx" />
        </view>
      </view>
    </view>

    <view class="fab" @click="goPublish"><up-icon name="plus" color="#fff" :size="17" /> 发布需求</view>

    <Modal :open="!!respondFor" title="确认响应需求" @close="respondFor = null">
      <view class="body-copy">确认响应「{{ respondTarget?.title ?? '' }}」吗？响应后需求将标记为处理中，由您继续跟进并完成服务。</view>
      <view class="modal-actions">
        <view class="ghost-button" @click="respondFor = null">取消</view>
        <view class="primary-button" @click="confirmRespond">确认响应</view>
      </view>
    </Modal>

    <Modal :open="!!completeFor" :title="`标记完成 · ${completeTarget?.title ?? ''}`" @close="closeComplete">
      <view class="field">
        <text class="label">完成图片</text>
        <view v-if="completeImage" class="proof-preview">
          <image :src="completeImage" mode="aspectFill" style="width:180rpx;height:180rpx;border-radius:12rpx" />
          <view class="proof-actions"><view class="ghost-button" @click="chooseImage">更换图片</view><text class="link-danger" @click="completeImage = undefined">移除图片</text></view>
        </view>
        <view v-else class="proof-upload" @click="chooseImage"><up-icon name="photo" :size="18" /> 点击上传图片</view>
      </view>
      <view class="field">
        <text class="label">完成说明</text>
        <textarea class="textarea" v-model="completeNote" maxlength="200" placeholder="简单说明服务完成情况，例如送达时间、老人反馈等" />
      </view>
      <view v-if="completeError" class="link-danger">{{ completeError }}</view>
      <view class="modal-actions">
        <view class="ghost-button" @click="closeComplete">取消</view>
        <view class="primary-button" @click="confirmComplete">确认完成</view>
      </view>
    </Modal>
  </view>
    <AuthLoginModal />
</template>

<style scoped>
.care-page { padding-bottom: 152rpx; }
.care-tabs { margin: 0 28rpx 22rpx; }
.care-tabs .tab { min-width: 0; padding: 14rpx 4rpx; font-size: calc(24rpx * var(--qsw-text-scale, 1)); white-space: nowrap; }
.care-empty { margin: 0 28rpx; }
.need-list { display: flex; flex-direction: column; gap: 18rpx; padding: 0 28rpx; }
.need-card { padding: 26rpx; border: 1rpx solid #e8eeeb; }
.need-time { display: inline-flex; align-items: center; gap: 6rpx; }
.need-head { display: flex; align-items: center; gap: 12rpx; flex-wrap: wrap; }
.need-head .points-badge { margin-left: auto; }
.need-desc { margin: 6rpx 0 14rpx; line-height: 1.6; }
.need-meta { display: flex; flex-wrap: wrap; gap: 8rpx 24rpx; color: #61766e; font-size: calc(24rpx * var(--qsw-text-scale, 1)); }
.need-actions { margin-top: 18rpx; display: flex; align-items: center; }
.need-actions .primary-button { padding: 14rpx 30rpx; font-size: calc(26rpx * var(--qsw-text-scale, 1)); }
.need-done { color: #168773; font-size: calc(24rpx * var(--qsw-text-scale, 1)); }
.need-note { color: #b8812a; font-size: calc(24rpx * var(--qsw-text-scale, 1)); }
.need-completion { margin-top: 16rpx; background: #f7faf9; border-radius: 12rpx; padding: 16rpx; }
.fab { position: fixed; right: 28rpx; bottom: 60rpx; display: flex; align-items: center; gap: 8rpx; padding: 20rpx 30rpx; background: #168773; color: #fff; border-radius: 999rpx; font-size: calc(27rpx * var(--qsw-text-scale, 1)); font-weight: 600; box-shadow: 0 8rpx 24rpx rgba(22,135,115,0.32); z-index: 15; }
.modal-actions { display: flex; gap: 16rpx; margin-top: 28rpx; }
.modal-actions > .ghost-button, .modal-actions > .primary-button { flex: 1; }
.proof-preview { display: flex; flex-direction: column; gap: 12rpx; }
.proof-actions { display: flex; align-items: center; gap: 20rpx; }
.proof-upload { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 180rpx; background: #f7faf9; border: 2rpx dashed #cfddd6; border-radius: 14rpx; color: #81918d; font-size: calc(25rpx * var(--qsw-text-scale, 1)); }
.link-danger { color: #c7594e; font-size: calc(24rpx * var(--qsw-text-scale, 1)); }
</style>
