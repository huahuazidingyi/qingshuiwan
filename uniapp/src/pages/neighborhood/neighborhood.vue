<script setup lang="ts">
import { ref, computed } from 'vue'
import { useCommunity } from '../../store/community'
import PageHeader from '../../components/PageHeader.vue'
import Icon from '../../components/Icon.vue'

const { state, addComment, likePost } = useCommunity()
const commentDrafts = ref<Record<string, string>>({})

function handleComment(postId: string) {
  const r = addComment(postId, commentDrafts.value[postId] || '')
  if (r.ok) commentDrafts.value = { ...commentDrafts.value, [postId]: '' }
  else uni.showToast({ title: r.message, icon: 'none' })
}
function handleLike(postId: string) { likePost(postId) }
function goPublish() { uni.navigateTo({ url: '/pages/sub/neighborhood-publish' }) }

const visiblePosts = computed(() => state.posts.filter((p: any) =>
  p.status === '已发布' || (p.author === '林晓' && p.status === '待审核')
))
function visibleComments(post: any) {
  return post.comments.filter((c: any) => c.status === '已发布' || (c.status === '待审核' && c.author === '林晓'))
}
</script>

<template>
  <view class="community-page">
    <PageHeader title="邻里动态" subtitle="分享身边的小美好，让邻里更靠近" />

    <view v-for="post in visiblePosts" :key="post.id" class="post-card card">
      <view class="post-head">
        <view class="post-avatar">{{ post.author.slice(0, 1) }}</view>
        <view class="grow">
          <view class="strong">{{ post.author }}</view>
          <view class="muted">{{ post.date }}</view>
        </view>
        <text v-if="post.status === '待审核'" class="status-pill is-pending">待审核</text>
      </view>
      <view class="post-content">{{ post.content }}</view>
      <image v-if="post.image" class="post-image" :src="post.image" mode="widthFix" />
      <view class="post-actions">
        <view class="act" @click="handleLike(post.id)"><Icon name="heart" :size="17" /><text>{{ post.likes }}</text></view>
        <view class="act"><Icon name="comment" :size="17" /><text>{{ visibleComments(post).length }}</text></view>
      </view>
      <view v-if="visibleComments(post).length" class="post-comments">
        <view v-for="c in visibleComments(post)" :key="c.id" class="comment-line"><text class="strong">{{ c.author }}</text>{{ c.content }}</view>
      </view>
      <view class="comment-input">
        <input v-model="commentDrafts[post.id]" placeholder="友善评论，传递邻里温度…" maxlength="200" />
        <view class="send" :class="!(commentDrafts[post.id] || '').trim() ? 'disabled' : ''" @click="handleComment(post.id)">评论</view>
      </view>
    </view>

    <view class="fab" @click="goPublish">＋ 发布动态</view>
  </view>
</template>

<style scoped>
.post-card { margin: 0 24rpx 18rpx; padding: 24rpx; }
.post-head { display: flex; align-items: center; gap: 16rpx; margin-bottom: 16rpx; }
.post-avatar { width: 68rpx; height: 68rpx; border-radius: 50%; background: #e6f5ef; color: #168773; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 28rpx; }
.grow { flex: 1; }
.post-content { font-size: 28rpx; line-height: 1.7; color: #334842; margin-bottom: 12rpx; }
.post-image { width: 100%; border-radius: 14rpx; margin-bottom: 14rpx; }
.post-actions { display: flex; gap: 36rpx; color: #81918d; font-size: 25rpx; }
.post-actions .act { display: inline-flex; align-items: center; gap: 8rpx; }
.post-comments { background: #f7faf9; border-radius: 12rpx; padding: 16rpx 18rpx; margin-top: 14rpx; }
.comment-line { font-size: 25rpx; line-height: 1.7; color: #435a54; }
.comment-line .strong { margin-right: 10rpx; }
.comment-input { display: flex; align-items: center; gap: 12rpx; margin-top: 16rpx; }
.comment-input input { flex: 1; background: #f2f5f3; border-radius: 999rpx; padding: 14rpx 24rpx; font-size: 25rpx; }
.comment-input .send { padding: 12rpx 26rpx; background: #168773; color: #fff; border-radius: 999rpx; font-size: 24rpx; }
.comment-input .send.disabled { opacity: 0.45; }
.fab { position: fixed; right: 28rpx; bottom: 60rpx; display: flex; align-items: center; gap: 8rpx; padding: 20rpx 30rpx; background: #168773; color: #fff; border-radius: 999rpx; font-size: 27rpx; font-weight: 600; box-shadow: 0 8rpx 24rpx rgba(22,135,115,0.32); z-index: 15; }
</style>
