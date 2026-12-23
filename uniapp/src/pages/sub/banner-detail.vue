<script setup lang="ts">
import { largeText } from '../../store/text-mode'
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { useCommunity } from '../../store/community'

/**
 * 首页 banner 轮播点击后进入的富文本文章详情页。
 * 文章内容由后台「首页轮播图文」创建维护，以公众号图文样式展示。
 * 通过 ?id=xxx 定位具体文章；无 id 时回退第一篇，保证兼容。
 */
type ArticleBlock = { type: string; text?: string; src?: string; caption?: string; items?: string[]; ordered?: boolean }

const { bannerArticles } = useCommunity()
const articleId = ref('')

onLoad((option: any) => {
  const raw = option?.id ? String(option.id) : ''
  try {
    articleId.value = raw ? decodeURIComponent(raw) : ''
  } catch {
    articleId.value = raw
  }
})

const article = computed<any>(
  () => bannerArticles.value.find((item: any) => item.id === articleId.value) ?? bannerArticles.value[0]
)

function decodeEntities(input: string): string {
  return input
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
}
function stripTags(html: string): string {
  return decodeEntities(html.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '')).trim()
}

/** 将后台编辑的富文本 HTML 拆成可渲染的内容块（段落/标题/图注/引用/列表）。 */
function parseArticle(html: string): ArticleBlock[] {
  const blocks: ArticleBlock[] = []
  let rest = String(html || '').trim()
  let guard = 0
  while (rest && guard < 600) {
    guard += 1
    rest = rest.replace(/^\s+/, '')
    if (!rest) break
    let match: RegExpMatchArray | null = null

    if ((match = rest.match(/^<p\b([^>]*)>([\s\S]*?)<\/p>/i))) {
      const text = stripTags(match[2])
      if (text) blocks.push({ type: /article-lead/i.test(match[1]) ? 'lead' : 'p', text })
      rest = rest.slice(match[0].length)
      continue
    }
    if ((match = rest.match(/^<h2\b[^>]*>([\s\S]*?)<\/h2>/i))) {
      const text = stripTags(match[1])
      if (text) blocks.push({ type: 'h2', text })
      rest = rest.slice(match[0].length)
      continue
    }
    if ((match = rest.match(/^<h3\b[^>]*>([\s\S]*?)<\/h3>/i))) {
      const text = stripTags(match[1])
      if (text) blocks.push({ type: 'h3', text })
      rest = rest.slice(match[0].length)
      continue
    }
    if ((match = rest.match(/^<figure\b[^>]*>([\s\S]*?)<\/figure>/i))) {
      const inner = match[1]
      const img = inner.match(/<img\b[^>]*src=["']([^"']+)["'][^>]*>/i)
      const cap = inner.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i)
      if (img) blocks.push({ type: 'figure', src: img[1], caption: cap ? stripTags(cap[1]) : '' })
      rest = rest.slice(match[0].length)
      continue
    }
    if ((match = rest.match(/^<blockquote\b[^>]*>([\s\S]*?)<\/blockquote>/i))) {
      const text = stripTags(match[1])
      if (text) blocks.push({ type: 'blockquote', text })
      rest = rest.slice(match[0].length)
      continue
    }
    if ((match = rest.match(/^<(ul|ol)\b[^>]*>([\s\S]*?)<\/\1>/i))) {
      const ordered = match[1].toLowerCase() === 'ol'
      const items: string[] = []
      const liRe = /<li\b[^>]*>([\s\S]*?)<\/li>/gi
      let li: RegExpExecArray | null
      while ((li = liRe.exec(match[2]))) {
        const text = stripTags(li[1])
        if (text) items.push(text)
      }
      if (items.length) blocks.push({ type: 'list', items, ordered })
      rest = rest.slice(match[0].length)
      continue
    }
    if ((match = rest.match(/^<img\b[^>]*src=["']([^"']+)["'][^>]*>/i))) {
      blocks.push({ type: 'figure', src: match[1], caption: '' })
      rest = rest.slice(match[0].length)
      continue
    }
    if (!rest.startsWith('<')) {
      // 纯文本片段：收集到下一个块级标签之前
      const cut = rest.search(/<(p|h2|h3|figure|blockquote|ul|ol|img|div|section)\b/i)
      const chunk = cut === -1 ? rest : rest.slice(0, cut)
      const text = stripTags(chunk)
      if (text) blocks.push({ type: 'p', text })
      rest = cut === -1 ? '' : rest.slice(cut)
      continue
    }
    // 其余不认识的标签（含空段落、容器标签）直接跳过
    rest = rest.replace(/^<[^>]+>/, '')
  }
  return blocks
}

const blocks = computed<ArticleBlock[]>(() => parseArticle(article.value?.content || ''))
</script>

<template>
  <view :class="{ 'qsw-large-text': largeText }" class="community-page detail-page banner-detail article-view">
    <view v-if="!article" class="empty-state">
      <view class="ic"><up-icon name="file-text" :size="46" ></up-icon></view>
      <view class="h3">内容暂未发布</view>
    </view>

    <view v-else class="article">
      <view class="article-header">
        <view class="article-title">{{ article.title || '共建清水湾' }}</view>
        <view class="article-meta">
          <image v-if="article.cover" class="article-avatar" :src="article.cover" mode="aspectFill" />
          <text class="article-source">{{ article.source || '清水湾社区' }}</text>
          <text class="article-date">{{ article.publishDate }}</text>
        </view>
      </view>

      <image
        v-if="article.cover"
        class="article-cover"
        :src="article.cover"
        mode="aspectFill"
        alt="文章封面"
      />

      <view class="article-body rich-content">
        <view v-for="(block, i) in blocks" :key="i" class="rich-block" :class="'rich-' + block.type">
          <template v-if="block.type === 'figure'">
            <image class="rich-img" :src="block.src" mode="widthFix" />
            <view v-if="block.caption" class="rich-caption">{{ block.caption }}</view>
          </template>
          <template v-else-if="block.type === 'list'">
            <view v-for="(li, j) in block.items || []" :key="j" class="rich-li">
              <text class="rich-bullet">{{ block.ordered ? (j + 1) + '.' : '•' }}</text>
              <text class="rich-li-text">{{ li }}</text>
            </view>
          </template>
          <text v-else class="rich-text">{{ block.text }}</text>
        </view>
      </view>

      <view class="article-footer">
        <text>清水湾社区 · 共建共享</text>
        <text>本文为社区宣传内容</text>
      </view>
    </view>
  </view>
</template>

<style scoped>
.community-page.banner-detail { padding: 0 0 48rpx; background: #f7faf9; }
.article { background: #fff; padding-bottom: 32rpx; }

.article-header { padding: 44rpx 36rpx 28rpx; }
.article-title {
  font-size: calc(48rpx * var(--qsw-text-scale, 1));
  line-height: 1.4;
  color: #1f3a2e;
  font-weight: 700;
  margin: 0 0 28rpx;
  letter-spacing: 0.6rpx;
}
.article-meta { display: flex; align-items: center; gap: 16rpx; font-size: calc(27rpx * var(--qsw-text-scale, 1)); color: #93a69b; }
.article-avatar { width: 44rpx; height: 44rpx; border-radius: 50%; background: #edf5ea; flex-shrink: 0; }
.article-source { color: #5b8f72; font-weight: 600; }
.article-date { color: #9fb0a6; }

.article-view .article-cover {
  display: block;
  width: calc(100% - 72rpx);
  height: 400rpx;
  margin: 0 36rpx 8rpx;
  border-radius: 16rpx;
  background: #eef2f0;
}

.article-body { padding: 20rpx 36rpx 36rpx; }
.rich-block { margin: 0 0 30rpx; font-size: calc(32rpx * var(--qsw-text-scale, 1)); line-height: 1.85; color: #35453d; }
.rich-block.rich-lead {
  color: #4a6557;
  font-size: calc(31rpx * var(--qsw-text-scale, 1));
  background: #f3f8f3;
  border-left: 6rpx solid #168773;
  padding: 20rpx 24rpx;
  border-radius: 0 12rpx 12rpx 0;
  margin-bottom: 40rpx;
}
.rich-block.rich-h2 {
  color: #244238;
  font-size: calc(37rpx * var(--qsw-text-scale, 1));
  font-weight: 700;
  line-height: 1.4;
  margin: 48rpx 0 24rpx;
  padding-left: 20rpx;
  border-left: 8rpx solid #168773;
}
.rich-block.rich-h3 { color: #2f5544; font-size: calc(33rpx * var(--qsw-text-scale, 1)); font-weight: 650; margin: 40rpx 0 16rpx; }
.rich-block.rich-blockquote {
  margin: 36rpx 0;
  padding: 24rpx 28rpx;
  background: #f7faf7;
  border-radius: 16rpx;
  color: #6d8176;
  font-size: calc(29rpx * var(--qsw-text-scale, 1));
  line-height: 1.75;
}
.rich-block.rich-figure { margin: 32rpx 0; }
.rich-text { white-space: pre-wrap; }
.rich-img { display: block; width: 100%; border-radius: 16rpx; background: #eef2f0; }
.rich-caption { font-size: calc(25rpx * var(--qsw-text-scale, 1)); color: #9aaca3; text-align: center; margin-top: 12rpx; line-height: 1.6; }
.rich-block.rich-list { margin-bottom: 32rpx; }
.rich-li { display: flex; align-items: flex-start; gap: 14rpx; margin-bottom: 16rpx; line-height: 1.85; }
.rich-bullet { color: #168773; font-weight: 700; flex-shrink: 0; }
.rich-li-text { flex: 1; }

.article-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: 36rpx 36rpx 0;
  padding-top: 28rpx;
  border-top: 1rpx solid #eef2ef;
  font-size: calc(25rpx * var(--qsw-text-scale, 1));
  color: #a9b8af;
}
</style>


