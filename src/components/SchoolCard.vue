<template>
  <view class="school-card" @tap="handleClick">
    <!-- 左侧 Logo -->
    <view class="card-logo">
      <text class="logo-text">{{ schoolInitial }}</text>
    </view>

    <!-- 中间信息 -->
    <view class="card-content">
      <view class="school-name-row">
        <text class="school-name">{{ schoolData.name }}</text>
        <view class="school-tags">
          <text 
            v-for="(tag, index) in displayTags" 
            :key="index" 
            :class="['tag', getTagClass(tag)]"
          >{{ tag }}</text>
        </view>
      </view>
      <text class="school-location">{{ locationText }}</text>
      <view class="school-meta" v-if="schoolData.latest_score">
        <text class="meta-label">最新分数线</text>
        <text class="meta-value">{{ schoolData.latest_score }}分</text>
      </view>
    </view>

    <!-- 右侧概率标签 -->
    <view class="card-action">
      <view :class="['probability-badge', getProbabilityClass()]">
        <text>{{ probabilityText }}</text>
      </view>
      <view class="view-detail-wrapper">
        <text class="view-detail">查看详情</text>
        <wd-icon name="arrow-right" size="20rpx" color="#007AFF" />
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'

interface SchoolCardData {
  code?: string
  name: string
  province?: string
  city?: string
  tags?: string[]
  latest_score?: number
  probability?: 'rush' | 'stable' | 'safe' // 冲/稳/保
}

interface Props {
  schoolData: SchoolCardData
}

const props = defineProps<Props>()

// 学校名首字母
const schoolInitial = computed(() => {
  return props.schoolData.name?.charAt(0) || '校'
})

// 显示标签（最多3个）
const displayTags = computed(() => {
  const tags = props.schoolData.tags || []
  const priority = ['985', '211', '双一流', '自划线']
  const sorted = [...tags].sort((a, b) => {
    const ai = priority.indexOf(a)
    const bi = priority.indexOf(b)
    return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi)
  })
  return sorted.slice(0, 3)
})

// 所在地文本
const locationText = computed(() => {
  const { province, city } = props.schoolData
  if (province && city) {
    return `${province} · ${city}`
  } else if (province) {
    return province
  } else if (city) {
    return city
  }
  return ''
})

// 概率文本
const probabilityText = computed(() => {
  const prob = props.schoolData.probability
  if (prob === 'rush') return '冲'
  if (prob === 'stable') return '稳'
  if (prob === 'safe') return '保'
  return '查看'
})

// 标签样式类
function getTagClass(tag: string): string {
  if (tag === '985') return 'tag-985'
  if (tag === '211') return 'tag-211'
  if (tag === '双一流') return 'tag-yiliu'
  if (tag === '自划线') return 'tag-zihua'
  return 'tag-default'
}

// 概率标签样式类
function getProbabilityClass(): string {
  const prob = props.schoolData.probability
  if (prob === 'rush') return 'prob-rush'
  if (prob === 'stable') return 'prob-stable'
  if (prob === 'safe') return 'prob-safe'
  return 'prob-default'
}

// 点击事件
function handleClick() {
  const code = props.schoolData.code
  if (code) {
    uni.navigateTo({
      url: `/subpkg_school/detail?school_code=${code}&name=${encodeURIComponent(props.schoolData.name)}`
    })
  } else {
    uni.showToast({
      title: '学校信息不完整',
      icon: 'none'
    })
  }
}
</script>

<style lang="scss" scoped>
.school-card {
  display: flex;
  align-items: center;
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(20rpx);
  -webkit-backdrop-filter: blur(20rpx);
  border-radius: 24rpx; // Apple风格大圆角
  padding: 28rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06); // 更柔和的阴影
  border: 1rpx solid rgba(0, 0, 0, 0.05);
  transition: all 0.2s ease;
  
  &:active {
    transform: scale(0.98);
    background: rgba(255, 255, 255, 1);
  }
}

// Logo
.card-logo {
  width: 104rpx;
  height: 104rpx;
  border-radius: 24rpx; // Apple风格圆角
  background: linear-gradient(135deg, #007AFF 0%, #5AC8FA 100%); // Apple Blue Gradient
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 24rpx;
  flex-shrink: 0;
  box-shadow: 0 4rpx 12rpx rgba(0, 122, 255, 0.25);
  
  .logo-text {
    font-size: 44rpx;
    color: #fff;
    font-weight: 600; // Apple字体粗细
  }
}

// 内容区
.card-content {
  flex: 1;
  overflow: hidden;
  margin-right: 16rpx;
}

.school-name-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8rpx;
  margin-bottom: 8rpx;
}

.school-name {
  font-size: 32rpx;
  font-weight: 600; // Apple字体粗细
  color: #1D1D1F; // Apple主文字色
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.school-tags {
  display: flex;
  gap: 6rpx;
  flex-wrap: wrap;
}

.tag {
  font-size: 20rpx;
  padding: 6rpx 14rpx;
  border-radius: 12rpx; // Apple风格圆角
  white-space: nowrap;
  font-weight: 500;
  
  &.tag-985 {
    background: linear-gradient(135deg, #FF3B30 0%, #FF6B6B 100%); // Apple Red
    color: #fff;
  }
  
  &.tag-211 {
    background: linear-gradient(135deg, #34C759 0%, #4ECDC4 100%); // Apple Green
    color: #fff;
  }
  
  &.tag-yiliu {
    background: linear-gradient(135deg, #007AFF 0%, #5AC8FA 100%); // Apple Blue
    color: #fff;
  }
  
  &.tag-zihua {
    background: linear-gradient(135deg, #AF52DE 0%, #BF5AF2 100%); // Apple Purple
    color: #fff;
  }
  
  &.tag-default {
    background: rgba(242, 242, 247, 0.8);
    color: #86868B;
  }
}

.school-location {
  font-size: 24rpx;
  color: #6B7280;
  display: block;
  margin-bottom: 8rpx;
}

.school-meta {
  display: flex;
  align-items: center;
  gap: 8rpx;
  
  .meta-label {
    font-size: 22rpx;
    color: #9CA3AF;
  }
  
  .meta-value {
    font-size: 26rpx;
    font-weight: bold;
    color: #EF4444;
  }
}

// 右侧操作区
.card-action {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 12rpx;
  flex-shrink: 0;
}

.probability-badge {
  padding: 10rpx 24rpx;
  border-radius: 24rpx; // Apple风格圆角
  font-size: 24rpx;
  font-weight: 600; // Apple字体粗细
  white-space: nowrap;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.1);
  
  text {
    color: #fff;
  }
  
  &.prob-rush {
    background: linear-gradient(135deg, #FF3B30 0%, #FF6B6B 100%); // Apple Red
  }
  
  &.prob-stable {
    background: linear-gradient(135deg, #FF9500 0%, #FFB340 100%); // Apple Orange
  }
  
  &.prob-safe {
    background: linear-gradient(135deg, #34C759 0%, #4ECDC4 100%); // Apple Green
  }
  
  &.prob-default {
    background: rgba(242, 242, 247, 0.8);
    
    text {
      color: #86868B;
    }
  }
}

.view-detail-wrapper {
  display: flex;
  align-items: center;
  gap: 4rpx;
  
  .view-detail {
    font-size: 22rpx;
    color: #007AFF;
  }
}
</style>

