<template>
  <view class="favorites-container">
    <!-- 空状态 -->
    <view class="empty-state" v-if="favoriteSchools.length === 0">
      <view class="empty-icon-box">
        <wd-icon name="star" size="80rpx" color="#FFCC00" />
      </view>
      <text class="empty-text">暂无收藏</text>
      <text class="empty-hint">在 AI 对话或院校详情页收藏学校</text>
      <view class="empty-action" @tap="goToSearch">
        <text>去搜索院校</text>
      </view>
    </view>

    <!-- 收藏列表 -->
    <view v-else class="schools-list">
      <view 
        v-for="(school, index) in favoriteSchools" 
        :key="school.code || index"
        class="school-card"
        @tap="goToDetail(school)"
      >
        <view class="card-main">
          <view class="school-logo">
            <text>{{ school.name?.charAt(0) || '校' }}</text>
          </view>
          <view class="school-info">
            <text class="school-name">{{ school.name }}</text>
            <view class="school-tags">
              <text 
                v-for="(tag, ti) in (school.tags || []).slice(0, 3)" 
                :key="ti"
                :class="['tag-pill', getTagClass(tag)]"
              >{{ tag }}</text>
            </view>
            <view class="school-location" v-if="school.province">
              <wd-icon name="location" size="20rpx" color="#9CA3AF" />
              <text>{{ school.province }}</text>
            </view>
          </view>
          <view class="arrow-box">
            <wd-icon name="arrow-right" size="28rpx" color="#C7C7CC" />
          </view>
        </view>
        
        <!-- 删除按钮 -->
        <view class="delete-action" @tap.stop="removeFavorite(index)">
          <wd-icon name="delete" size="28rpx" color="#FF3B30" />
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'

interface FavoriteSchool {
  code?: string
  name: string
  tags?: string[]
  province?: string
}

const favoriteSchools = ref<FavoriteSchool[]>([])

onShow(() => {
  loadFavorites()
})

function loadFavorites() {
  try {
    const saved = uni.getStorageSync('fav_schools')
    if (saved && Array.isArray(saved)) {
      favoriteSchools.value = saved
    }
  } catch (error) {
    console.error('加载收藏失败:', error)
  }
}

function getTagClass(tag: string): string {
  if (tag === '985' || tag === '211') return 'tag-priority'
  return 'tag-standard'
}

function goToDetail(school: FavoriteSchool) {
  uni.navigateTo({
    url: `/subpkg_school/detail?school_code=${school.code || ''}&name=${encodeURIComponent(school.name)}`
  })
}

function removeFavorite(index: number) {
  uni.showModal({
    title: '确认取消',
    content: '确定要取消收藏该院校吗？',
    success: (res) => {
      if (res.confirm) {
        favoriteSchools.value.splice(index, 1)
        try {
          uni.setStorageSync('fav_schools', favoriteSchools.value)
          uni.showToast({
            title: '已取消收藏',
            icon: 'success'
          })
        } catch (error) {
          console.error('保存失败:', error)
        }
      }
    }
  })
}

function goToSearch() {
  uni.switchTab({
    url: '/pages/data/search'
  })
}
</script>

<style lang="scss" scoped>
.favorites-container {
  min-height: 100vh;
  background: #F7F7F8;
  padding: 24rpx;
}

// 空状态
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 160rpx 40rpx;
  
  .empty-icon-box {
    width: 160rpx;
    height: 160rpx;
    background: #FFFBEB;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 32rpx;
  }
  
  .empty-text {
    font-size: 32rpx;
    font-weight: 600;
    color: #1D1D1F;
    margin-bottom: 12rpx;
  }
  
  .empty-hint {
    font-size: 26rpx;
    color: #86868B;
    text-align: center;
    margin-bottom: 48rpx;
  }
  
  .empty-action {
    background: #000000;
    color: #fff;
    padding: 20rpx 48rpx;
    border-radius: 24rpx;
    font-size: 28rpx;
    font-weight: 500;
    
    &:active {
      opacity: 0.8;
    }
  }
}

// 收藏列表
.schools-list {
  padding-bottom: 40rpx;
}

.school-card {
  background: #FFFFFF;
  border-radius: 24rpx;
  padding: 28rpx 32rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.03);
  display: flex;
  align-items: center;
  gap: 20rpx;
  
  &:active {
    background: #F9F9FB;
  }
}

.card-main {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 20rpx;
}

.school-logo {
  width: 88rpx;
  height: 88rpx;
  background: #EFF6FF;
  border-radius: 20rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  
  text {
    font-size: 36rpx;
    font-weight: 600;
    color: #2563EB;
  }
}

.school-info {
  flex: 1;
  overflow: hidden;
}

.school-name {
  font-size: 32rpx;
  font-weight: 600;
  color: #1D1D1F;
  display: block;
  margin-bottom: 10rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.school-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
  margin-bottom: 10rpx;
}

.tag-pill {
  font-size: 22rpx;
  padding: 4rpx 14rpx;
  border-radius: 10rpx;
  font-weight: 500;
  
  &.tag-priority {
    background: #EFF6FF;
    color: #2563EB;
  }
  
  &.tag-standard {
    background: #F3F4F6;
    color: #4B5563;
  }
}

.school-location {
  display: flex;
  align-items: center;
  gap: 6rpx;
  
  text {
    font-size: 24rpx;
    color: #9CA3AF;
  }
}

.arrow-box {
  flex-shrink: 0;
}

.delete-action {
  padding: 16rpx;
  margin-left: 8rpx;
  border-radius: 12rpx;
  
  &:active {
    background: #FFEBEE;
  }
}
</style>
