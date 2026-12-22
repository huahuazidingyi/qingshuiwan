<script setup lang="ts">
</script>

<template>
  <slot />
</template>

<style>
:root {
  --green: #168773;
  --green-dark: #116958;
  --blue: #347fab;
  --muted: #81918d;
  --border: #e8eeeb;
  --bg: #f7faf9;
  --ink: #253c39;
  --orange: #d98243;
  --red: #c7594e;
}
page {
  background: #f7faf9;
  color: #253c39;
  font-family: "PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif;
  font-size: 28rpx;
  line-height: 1.5;
}
view, text { box-sizing: border-box; }
.h1 { font-size: 40rpx; font-weight: 700; line-height: 1.3; }
.h2 { font-size: 32rpx; font-weight: 700; line-height: 1.35; }
.h3 { font-size: 29rpx; font-weight: 650; line-height: 1.4; }
.strong { font-weight: 650; }
.muted { color: #81918d; font-size: 25rpx; }
.small { font-size: 24rpx; }
.page-pad { padding: 28rpx 24rpx 60rpx; }
.community-page { padding: 0 0 40rpx; }

/* 标签 */
.tag { display: inline-flex; align-items: center; padding: 4rpx 16rpx; border-radius: 999rpx; font-size: 22rpx; line-height: 1.6; }
.tag-green { background: #e6f5ef; color: #168773; }
.tag-blue { background: #e8f1f8; color: #347fab; }
.tag-orange { background: #fdf0e5; color: #c9772f; }
.tag-amber { background: #fbf3dc; color: #a8821c; }
.tag-gray { background: #eef1f0; color: #6b7b75; }
.status-pill { display: inline-flex; align-items: center; padding: 4rpx 14rpx; border-radius: 8rpx; font-size: 22rpx; }
.is-pending { background: #fdf3e3; color: #b8812a; }
.is-processing { background: #e8f1f8; color: #347fab; }
.is-complete { background: #e6f5ef; color: #168773; }
.is-danger { background: #fbecea; color: #c7594e; }

/* 区块标题 */
.section-head { display: flex; align-items: center; justify-content: space-between; margin: 34rpx 4rpx 18rpx; }
.section-head .h2 { font-size: 31rpx; }
.section-head .link { color: #81918d; font-size: 24rpx; display: inline-flex; align-items: center; }

/* 通用卡片 */
.card { background: #fff; border-radius: 22rpx; padding: 24rpx; box-shadow: 0 6rpx 24rpx rgba(37,60,57,0.05); }
.body-copy { font-size: 27rpx; line-height: 1.75; color: #435a54; }

/* 首页 banner */
.community-banner { position: relative; height: 320rpx; margin: 0 0 8rpx; overflow: hidden; }
.banner-slide { position: relative; display: block; width: 100%; height: 100%; }
.banner-slide .banner-img { width: 100%; height: 100%; }
.banner-slide-text { position: absolute; left: 0; right: 0; bottom: 0; padding: 60rpx 30rpx 34rpx; background: linear-gradient(to top, rgba(12,40,33,0.78), rgba(12,40,33,0)); color: #fff; }
.banner-slide-text .kicker { display: inline-flex; align-items: center; gap: 8rpx; font-size: 22rpx; opacity: 0.9; }
.banner-slide-text .h2 { color: #fff; margin: 10rpx 0 8rpx; }
.banner-slide-text .more { font-size: 23rpx; opacity: 0.92; }
.banner-dots { position: absolute; bottom: 20rpx; right: 26rpx; display: flex; gap: 10rpx; }
.banner-dots .dot { width: 12rpx; height: 12rpx; border-radius: 50%; background: rgba(255,255,255,0.5); }
.banner-dots .dot.active { width: 30rpx; border-radius: 8rpx; background: #fff; }

/* 金刚区 */
.quick-links { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12rpx; padding: 26rpx 16rpx; }
.quick-link { display: flex; flex-direction: column; align-items: center; gap: 12rpx; padding: 16rpx 0; }
.quick-icon { width: 92rpx; height: 92rpx; border-radius: 28rpx; display: flex; align-items: center; justify-content: center; font-size: 42rpx; }
.quick-icon.mint { background: #e6f5ef; color: #168773; }
.quick-icon.sky { background: #e8f1f8; color: #347fab; }
.quick-icon.teal { background: #e3f3ef; color: #0f8a74; }
.quick-link .lbl { font-size: 25rpx; font-weight: 600; color: #2c423d; }

/* 积分卡 */
.points-home-card { position: relative; overflow: hidden; display: block; margin: 4rpx 24rpx 10rpx; padding: 32rpx; border-radius: 26rpx; background: linear-gradient(135deg, #168773, #0f6e5c); color: #fff; }
.points-card-top { display: flex; align-items: flex-start; justify-content: space-between; font-size: 27rpx; }
.points-card-top .sub { display: block; font-size: 22rpx; opacity: 0.8; margin-top: 4rpx; }
.points-number { font-size: 76rpx; font-weight: 750; line-height: 1.2; margin: 22rpx 0 16rpx; }
.points-number .unit { font-size: 24rpx; font-weight: 500; margin-left: 8rpx; }
.points-number .detail { float: right; font-size: 23rpx; font-weight: 500; opacity: 0.9; margin-top: 40rpx; }
.points-card-footer { display: flex; justify-content: space-between; font-size: 22rpx; opacity: 0.88; }

/* 服务卡 */
.service-card { display: flex; gap: 20rpx; margin: 0 24rpx 20rpx; padding: 20rpx; background: #fff; border-radius: 20rpx; box-shadow: 0 4rpx 18rpx rgba(37,60,57,0.05); }
.service-photo { width: 176rpx; height: 176rpx; border-radius: 16rpx; flex-shrink: 0; }
.service-art { display: flex; align-items: center; justify-content: center; background: #e6f5ef; font-size: 60rpx; color: #168773; }
.service-art.blue-art { background: #e8f1f8; color: #347fab; }
.service-body { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.service-tags { display: flex; gap: 10rpx; margin-bottom: 8rpx; }
.service-body .h3 { margin: 4rpx 0 8rpx; }
.service-bottom { display: flex; align-items: center; justify-content: space-between; margin-top: auto; }
.points-badge { display: inline-flex; align-items: baseline; gap: 4rpx; color: #168773; font-weight: 700; font-size: 28rpx; }
.points-badge .unit { font-size: 20rpx; font-weight: 500; }
.meta { display: inline-flex; align-items: center; gap: 6rpx; color: #81918d; font-size: 24rpx; }

/* 首页列表小卡 */
.home-need, .home-post { display: flex; align-items: center; gap: 18rpx; margin: 0 24rpx 16rpx; padding: 20rpx; background: #fff; border-radius: 18rpx; }
.home-need .h3, .home-post .h3 { margin-bottom: 6rpx; }
.home-post .avatar { width: 64rpx; height: 64rpx; border-radius: 50%; background: #e6f5ef; color: #168773; display: flex; align-items: center; justify-content: center; font-weight: 700; flex-shrink: 0; }
.earn-hint { display: flex; align-items: center; gap: 8rpx; color: #81918d; font-size: 23rpx; margin: 4rpx 28rpx 20rpx; }

/* 权益卡 */
.reward-card { display: block; background: #fff; border-radius: 20rpx; overflow: hidden; box-shadow: 0 4rpx 18rpx rgba(37,60,57,0.05); }
.reward-image { position: relative; height: 220rpx; background: #e6f5ef; display: flex; align-items: center; justify-content: center; font-size: 84rpx; color: #168773; }
.reward-image.blue-art { background: #e8f1f8; color: #347fab; }
.reward-image .reward-cover { width: 100%; height: 100%; }
.reward-image .image-tag { position: absolute; top: 16rpx; left: 16rpx; background: rgba(255,255,255,0.9); padding: 4rpx 14rpx; border-radius: 8rpx; font-size: 21rpx; color: #435a54; }
.reward-body { padding: 20rpx; }
.reward-body .h3 { margin-bottom: 6rpx; }
.reward-price { display: flex; align-items: baseline; gap: 6rpx; margin-top: 10rpx; color: #168773; }
.reward-price .reward-points { font-size: 40rpx; font-weight: 750; }
.reward-price .unit { font-size: 22rpx; }

/* 页头 */
.page-heading { display: flex; align-items: center; gap: 14rpx; padding: 24rpx 24rpx 8rpx; }
.page-heading .back { width: 56rpx; height: 56rpx; border-radius: 50%; background: #fff; display: flex; align-items: center; justify-content: center; font-size: 36rpx; color: #253c39; }
.page-heading .h1 { font-size: 36rpx; }
.page-heading .sub { color: #81918d; font-size: 24rpx; margin-top: 4rpx; }

/* 分段 tab */
.tabs { display: flex; gap: 8rpx; padding: 8rpx; background: #eef2f0; border-radius: 14rpx; margin: 0 0 22rpx; }
.tabs .tab { flex: 1; text-align: center; padding: 14rpx 0; font-size: 26rpx; border-radius: 10rpx; color: #6b7b75; }
.tabs .tab.active { background: #fff; color: #168773; font-weight: 650; box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.05); }
.activity-tabs { display: flex; gap: 40rpx; border-bottom: 1rpx solid #e8eeeb; margin-bottom: 20rpx; }
.activity-tabs .tab { padding: 16rpx 4rpx; font-size: 28rpx; color: #81918d; position: relative; }
.activity-tabs .tab.active { color: #168773; font-weight: 650; }
.activity-tabs .tab.active::after { content: ""; position: absolute; left: 10%; right: 10%; bottom: -1rpx; height: 4rpx; border-radius: 4rpx; background: #168773; }

/* 列表项通用 */
.list-card { background: #fff; border-radius: 18rpx; padding: 22rpx; margin-bottom: 16rpx; box-shadow: 0 4rpx 16rpx rgba(37,60,57,0.04); }
.list-card .head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10rpx; }
.list-card .h3 { margin-bottom: 8rpx; }
.list-foot { display: flex; align-items: center; justify-content: space-between; margin-top: 14rpx; color: #81918d; font-size: 23rpx; }

/* 按钮 */
.primary-button { display: flex; align-items: center; justify-content: center; gap: 8rpx; padding: 22rpx 32rpx; background: #168773; color: #fff; border-radius: 16rpx; font-size: 28rpx; font-weight: 600; }
.primary-button.full { width: 100%; }
.secondary-button { display: flex; align-items: center; justify-content: center; gap: 8rpx; padding: 20rpx 32rpx; background: #e6f5ef; color: #168773; border-radius: 16rpx; font-size: 27rpx; font-weight: 600; }
.ghost-button { display: inline-flex; align-items: center; justify-content: center; padding: 14rpx 26rpx; border: 1rpx solid #d7e3de; border-radius: 12rpx; color: #435a54; font-size: 25rpx; background: #fff; }
.danger-button { display: inline-flex; align-items: center; justify-content: center; padding: 14rpx 26rpx; border-radius: 12rpx; color: #c7594e; font-size: 25rpx; background: #fbecea; }

/* 表单 */
.field { margin-bottom: 24rpx; }
.field .label { display: block; font-size: 26rpx; font-weight: 600; margin-bottom: 12rpx; color: #2c423d; }
.field .input, .field .textarea { width: 100%; background: #fff; border: 1rpx solid #e2eae6; border-radius: 14rpx; padding: 20rpx 22rpx; font-size: 27rpx; color: #253c39; }
.field .textarea { min-height: 180rpx; }
.field .hint { font-size: 22rpx; color: #81918d; margin-top: 8rpx; }
.picker-value { color: #253c39; }
.picker-placeholder { color: #a9b5b0; }

/* 弹窗 */
.modal-mask { position: fixed; inset: 0; background: rgba(10,30,25,0.45); z-index: 100; display: flex; align-items: flex-end; }
.modal-card { width: 100%; background: #fff; border-radius: 28rpx 28rpx 0 0; padding: 30rpx 28rpx 48rpx; max-height: 86vh; overflow-y: auto; }
.modal-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 24rpx; }
.modal-head .close { width: 52rpx; height: 52rpx; border-radius: 50%; background: #f2f5f3; display: flex; align-items: center; justify-content: center; font-size: 30rpx; color: #6b7b75; }

/* 空状态 */
.empty-state { display: flex; flex-direction: column; align-items: center; text-align: center; padding: 80rpx 40rpx; color: #81918d; }
.empty-state .ic { width: 120rpx; height: 120rpx; border-radius: 50%; background: #e6f5ef; display: flex; align-items: center; justify-content: center; font-size: 56rpx; color: #168773; margin-bottom: 24rpx; }
.empty-state .h3 { color: #2c423d; margin-bottom: 10rpx; }
.empty-state .secondary-button { margin-top: 24rpx; }

/* 富文本文章 */
.article-view { background: #fff; padding: 32rpx 28rpx; }
.article-view .article-title { font-size: 40rpx; font-weight: 750; line-height: 1.35; margin-bottom: 16rpx; }
.article-view .article-meta { color: #81918d; font-size: 23rpx; margin-bottom: 28rpx; }
.article-view .article-cover { width: 100%; border-radius: 16rpx; margin-bottom: 28rpx; }
.rich-content { font-size: 28rpx; line-height: 1.85; color: #334842; }

/* 提示条 */
.notice { display: flex; align-items: flex-start; gap: 14rpx; background: #eef6f2; border-radius: 16rpx; padding: 20rpx; color: #2c6b58; font-size: 25rpx; line-height: 1.6; }
.hint-bar { display: flex; align-items: center; gap: 8rpx; color: #81918d; font-size: 23rpx; margin: 16rpx 4rpx; }
</style>
