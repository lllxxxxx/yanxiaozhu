<template>
  <view class="interview-page">
    <!-- 消息列表 -->
    <scroll-view
      class="message-scroll"
      scroll-y
      :scroll-top="scrollTop"
      :scroll-with-animation="true"
    >
      <!-- 欢迎/模式选择 -->
      <view v-if="messages.length === 0" class="welcome-view">
        <image src="/static/logo.png" mode="aspectFit" class="teacher-logo-large" />
        <text class="title">AI 模拟面试</text>
        <text class="subtitle">我是您的考研面试导师。准备好开始了吗？</text>
        
        <view class="mode-grid">
          <view class="mode-card" @tap="startInterview('chinese')">
            <text class="m-title">中文面试</text>
            <text class="m-desc">专业课/综合素质</text>
          </view>
          <view class="mode-card" @tap="startInterview('english')">
            <text class="m-title">英文面试</text>
            <text class="m-desc">口语交流/自我介绍</text>
          </view>
        </view>
      </view>

      <!-- 聊天内容 (ChatGPT Style) -->
      <view class="message-list">
        <view 
          v-for="(msg, index) in messages" 
          :key="index" 
          :class="['message-row', msg.role]"
        >
          <!-- 导师头像 -->
          <view v-if="msg.role === 'assistant'" class="avatar assistant">
            <wd-icon name="user" size="32rpx" color="#fff" />
          </view>

          <view class="msg-body">
            <view :class="['msg-content', msg.role]">
              <text class="text">{{ msg.content }}</text>
              <!-- 评分小件 -->
              <view v-if="msg.score !== undefined" class="score-pill">
                导师打分：{{ msg.score }}
              </view>
            </view>
          </view>
        </view>

        <!-- 加载指示 -->
        <view v-if="isLoading" class="message-row assistant">
          <view class="avatar assistant">
            <wd-icon name="user" size="32rpx" color="#fff" />
          </view>
          <view class="msg-body">
            <view class="typing-dots">
              <view class="dot"></view>
              <view class="dot"></view>
              <view class="dot"></view>
            </view>
          </view>
        </view>
      </view>

      <view class="bottom-placeholder"></view>
    </scroll-view>

    <!-- 底部悬浮输入栏 -->
    <view class="floating-bar">
      <view class="capsule">
        <input
          class="main-input"
          v-model="inputText"
          placeholder="回答导师提问..."
          :disabled="isLoading || messages.length === 0"
          confirm-type="send"
          @confirm="sendMessage"
        />
        <view 
          class="send-btn"
          :class="{ active: inputText.trim() && !isLoading }"
          @tap="sendMessage"
        >
          <wd-icon name="arrow-up" size="40rpx" color="#fff" />
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, nextTick } from 'vue'

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  score?: number
}

const messages = ref<ChatMessage[]>([])
const inputText = ref('')
const isLoading = ref(false)
const scrollTop = ref(0)
const interviewMode = ref<'chinese' | 'english'>('chinese')

async function startInterview(mode: 'chinese' | 'english') {
  interviewMode.value = mode
  messages.value.push({
    role: 'assistant',
    content: mode === 'chinese' ? '你好，我是面试组导师。请先做一个简单的自我介绍。' : 'Hello, I am your interviewer. Please start with a brief self-introduction.'
  })
  scrollToBottom()
}

async function sendMessage() {
  const text = inputText.value.trim()
  if (!text || isLoading.value) return

  messages.value.push({ role: 'user', content: text })
  inputText.value = ''
  scrollToBottom()

  isLoading.value = true
  try {
    const prompt = `作为考研面试导师，评价学生的回答并继续提问。回答：${text}。模式：${interviewMode.value}。请在回复中包含“评分：XX分”字样以便识别。`
    const res = await wx.cloud.callFunction({
      name: 'ai_search',
      data: { prompt }
    }) as any
    if (res.result.success) {
      const reply = res.result.reply || ''
      const scoreMatch = reply.match(/(?:评分|Score)[：:]\s*(\d+)/)
      messages.value.push({
        role: 'assistant',
        content: reply,
        score: scoreMatch ? parseInt(scoreMatch[1]) : undefined
      })
    }
  } finally {
    isLoading.value = false
    scrollToBottom()
  }
}

function scrollToBottom() {
  nextTick(() => {
    scrollTop.value = scrollTop.value >= 99999 ? 100000 : 99999
  })
}
</script>

<style lang="scss" scoped>
.interview-page {
  height: 100vh;
  background: #F7F7F8;
  display: flex;
  flex-direction: column;
}

.message-scroll { flex: 1; }

.welcome-view {
  padding: 100rpx 40rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.teacher-logo-large {
  width: 140rpx; 
  height: 140rpx; 
  border-radius: 32rpx; 
  margin-bottom: 32rpx;
  box-shadow: 0 8rpx 24rpx rgba(0,0,0,0.05);
}

.title { font-size: 44rpx; font-weight: 600; color: #1D1D1F; margin-bottom: 12rpx; }
.subtitle { font-size: 28rpx; color: #86868B; margin-bottom: 60rpx; }

.mode-grid { display: flex; gap: 24rpx; width: 100%; }
.mode-card {
  flex: 1; background: #fff; border-radius: 24rpx; padding: 40rpx 24rpx; box-shadow: 0 4rpx 12rpx rgba(0,0,0,0.02);
  .m-title { font-size: 32rpx; font-weight: 600; color: #1D1D1F; display: block; margin-bottom: 8rpx; }
  .m-desc { font-size: 22rpx; color: #86868B; }
  &:active { background: #F2F2F7; }
}

.message-list { padding: 40rpx 32rpx; }
.message-row {
  display: flex; margin-bottom: 48rpx;
  &.user { flex-direction: row-reverse; }
}

.avatar {
  width: 64rpx; height: 64rpx; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0;
  &.assistant { background: #000; margin-right: 24rpx; }
}

.msg-body { max-width: 85%; }
.msg-content {
  &.assistant { padding: 8rpx 0; .text { font-size: 30rpx; line-height: 1.7; color: #374151; } }
  &.user { background: #000; color: #fff; padding: 16rpx 32rpx; border-radius: 36rpx; .text { font-size: 30rpx; line-height: 1.5; } }
}

.score-pill { display: inline-block; margin-top: 16rpx; font-size: 22rpx; color: #10A37F; background: #E7F6F2; padding: 4rpx 16rpx; border-radius: 10rpx; font-weight: 600; }

.typing-dots {
  display: flex; gap: 8rpx; padding: 20rpx 0;
  .dot { width: 12rpx; height: 12rpx; background: #C7C7CC; border-radius: 50%; animation: blink 1.4s infinite; }
}
@keyframes blink { 0%, 100% { opacity: 0.3; } 50% { opacity: 1; } }

.bottom-placeholder { height: 200rpx; }

.floating-bar {
  position: fixed; bottom: 0; left: 0; right: 0; padding: 0 32rpx calc(40rpx + env(safe-area-inset-bottom));
}

.capsule {
  background: #fff; height: 100rpx; border-radius: 50rpx; display: flex; align-items: center; padding: 0 12rpx 0 40rpx; box-shadow: 0 8rpx 32rpx rgba(0,0,0,0.1);
}

.main-input { flex: 1; height: 100rpx; font-size: 30rpx; }
.send-btn {
  width: 76rpx; height: 76rpx; background: #E5E5EA; border-radius: 50%; display: flex; align-items: center; justify-content: center;
  &.active { background: #000; }
}
</style>
