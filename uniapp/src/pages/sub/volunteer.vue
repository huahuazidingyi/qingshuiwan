<script setup lang="ts">
import AuthLoginModal from '../../components/AuthLoginModal.vue'
import { largeText } from '../../store/text-mode'
import { ref, computed } from 'vue'
import { useCommunity } from '../../store/community'
import ServiceCard from '../../components/ServiceCard.vue'

const categories = ['全部', '环境保护', '邻里关爱', '文化服务'] as const
type FilterCategory = (typeof categories)[number]

const { services } = useCommunity()
const activeCategory = ref<FilterCategory>('全部')
const visibleServices = computed<any[]>(() =>
  services.value.filter((service: any) => activeCategory.value === '全部' || service.category === activeCategory.value)
)

function selectCategory(category: FilterCategory) {
  activeCategory.value = category
}
</script>

<template>
  <view :class="{ 'qsw-large-text': largeText }" class="community-page volunteer-page">
    <view class="tabs-wrap">
      <view class="tabs" aria-label="服务主题筛选">
        <view
          v-for="category in categories"
          :key="category"
          class="tab"
          :class="activeCategory === category ? 'active' : ''"
          @click="selectCategory(category)"
        >
          {{ category }}
        </view>
      </view>
    </view>

    <view v-if="visibleServices.length > 0" class="service-list">
      <ServiceCard v-for="service in visibleServices" :key="service.id" :service="service" />
    </view>

    <view v-else class="empty-wrap">
      <view class="empty-state card">
        <view class="ic"><up-icon name="heart" :size="46" ></up-icon></view>
        <view class="h3">暂无符合条件的服务</view>
        <view class="muted">换一个服务主题看看，或稍后再来发现新的活动。</view>
        <view class="secondary-button" @click="selectCategory('全部')">查看全部服务</view>
      </view>
    </view>
  </view>
    <AuthLoginModal />
</template>

<style scoped>
.community-page.volunteer-page { padding: 8rpx 0 60rpx; }
.tabs-wrap { padding: 20rpx 28rpx 0; }
.empty-wrap { padding: 0 28rpx; }
</style>


