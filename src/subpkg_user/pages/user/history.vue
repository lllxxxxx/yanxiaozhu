<template>
  <view class="history-container">
    <!-- 空状态 -->
    <view class="empty-state" v-if="chatHistory.length === 0">
      <view class="empty-icon-box">
        <wd-icon name="chat" size="80rpx" color="#C7C7CC" />
      </view>
      <text class="empty-text">暂无历史对话</text>
      <text class="empty-hint">在首页与 AI 对话后，记录会显示在这里</text>
      <view class="empty-action" @tap="goToChat">
        <text>开始对话</text>
      </view>
    </view>

    <!-- 历史列表 -->
    <view v-else class="history-list">
      <view 
        v-for="(item, index) in chatHistory" 
        :key="item.id || index"
        class="history-card"
        @tap="viewHistory(item)"
      >
        <view class="card-main">
          <view class="card-icon">
            <wd-icon name="chat" size="40rpx" color="#007AFF" />
          </view>
          <view class="card-content">
            <text class="card-title">{{ item.title || 'AI 咨询' }}</text>
            <text class="card-preview">{{ item.preview || '查看对话记录...' }}</text>
            <text class="card-time">{{ formatTime(item.time) }}</text>
          </view>
          <view class="card-arrow">
            <wd-icon name="arrow-right" size="28rpx" color="#C7C7CC" />
          </view>
        </view>
        
        <!-- 删除按钮 -->
        <view class="delete-action" @tap.stop="deleteHistory(index)">
          <wd-icon name="delete" size="28rpx" color="#FF3B30" />
        </view>
      </view>
      
      <!-- 清空全部 -->
      <view class="clear-all-section" v-if="chatHistory.length > 0">
        <view class="clear-all-btn" @tap="clearAllHistory">
          <text>清空全部历史</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  cards?: any[]
}

interface ChatHistoryItem {
  id: string
  title?: string
  preview?: string
  time?: number
  messages?: ChatMessage[]
}

const chatHistory = ref<ChatHistoryItem[]>([])

onShow(() => {
  loadHistory()
})

function loadHistory() {
  try {
    const saved = uni.getStorageSync('chat_history')
    if (saved && Array.isArray(saved)) {
      chatHistory.value = saved
    }
  } catch (error) {
    console.error('加载历史对话失败:', error)
  }
}

function formatTime(timestamp?: number): string {
  if (!timestamp) return ''
  const date = new Date(timestamp)
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor(diff / (1000 * 60 * 60))
  const minutes = Math.floor(diff / (1000 * 60))
  
  if (minutes < 1) {
    return '刚刚'
  } else if (minutes < 60) {
    return `${minutes}分钟前`
  } else if (hours < 24) {
    return `${hours}小时前`
  } else if (days === 1) {
    return '昨天'
  } else if (days < 7) {
    return `${days}天前`
  } else {
    return `${date.getMonth() + 1}月${date.getDate()}日`
  }
}

function viewHistory(item: ChatHistoryItem) {
  // 设置需要恢复的对话 ID
  uni.setStorageSync('restore_chat_session', item.id)
  
  // 跳转到首页（TabBar 页面）
  uni.switchTab({
    url: '/pages/index/index'
  })
}

function deleteHistory(index: number) {
  uni.showModal({
    title: '确认删除',
    content: '确定要删除这条对话记录吗？',
    success: (res) => {
      if (res.confirm) {
        chatHistory.value.splice(index, 1)
        try {
          uni.setStorageSync('chat_history', chatHistory.value)
          uni.showToast({
            title: '已删除',
            icon: 'success'
          })
        } catch (error) {
          console.error('删除失败:', error)
        }
      }
    }
  })
}

function clearAllHistory() {
  uni.showModal({
    title: '清空全部',
    content: '确定要清空所有对话记录吗？此操作不可恢复。',
    confirmColor: '#FF3B30',
    success: (res) => {
      if (res.confirm) {
        chatHistory.value = []
        try {
          uni.removeStorageSync('chat_history')
          uni.showToast({
            title: '已清空',
            icon: 'success'
          })
        } catch (error) {
          console.error('清空失败:', error)
        }
      }
    }
  })
}

function goToChat() {
  uni.switchTab({
    url: '/pages/index/index'
  })
}
</script>

<style lang="scss" scoped>
.history-container {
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
    background: #F2F2F7;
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

// 历史列表
.history-list {
  padding-bottom: 40rpx;
}

.history-card {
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

.card-icon {
  width: 72rpx;
  height: 72rpx;
  background: #EFF6FF;
  border-radius: 18rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.card-content {
  flex: 1;
  overflow: hidden;
}

.card-title {
  font-size: 30rpx;
  font-weight: 600;
  color: #1D1D1F;
  display: block;
  margin-bottom: 8rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-preview {
  font-size: 26rpx;
  color: #86868B;
  display: block;
  margin-bottom: 8rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-time {
  font-size: 22rpx;
  color: #C7C7CC;
}

.card-arrow {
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

// 清空全部
.clear-all-section {
  margin-top: 40rpx;
  padding-top: 40rpx;
  border-top: 1rpx solid #E5E5EA;
}

.clear-all-btn {
  text-align: center;
  padding: 24rpx;
  
  text {
    font-size: 28rpx;
    color: #FF3B30;
  }
  
  &:active {
    opacity: 0.6;
  }
}
</style>
