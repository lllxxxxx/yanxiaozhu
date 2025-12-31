<template>
  <view class="chat-page">
    <!-- 顶部操作栏 (有消息时显示) -->
    <view class="top-action-bar" v-if="messages.length > 0">
      <view class="new-chat-btn" @tap="startNewChat">
        <wd-icon name="add" size="28rpx" color="#007AFF" />
        <text>新对话</text>
      </view>
    </view>

    <!-- 消息列表 -->
    <scroll-view
      class="message-scroll"
      scroll-y
      :scroll-top="scrollTop"
      :scroll-with-animation="true"
      @scrolltoupper="loadMoreHistory"
    >
      <!-- 欢迎区域 -->
      <view v-if="messages.length === 0" class="welcome-container">
        <view class="ai-brand">
          <image src="/static/logo.png" mode="aspectFit" class="brand-logo-img" />
          <text class="brand-name">研小助</text>
          <text class="brand-tagline">您的考研 AI 助手</text>
        </view>
        
        <view class="quick-grid">
          <view 
            class="quick-item" 
            v-for="(item, index) in quickQuestions" 
            :key="index"
            @tap="sendQuickQuestion(item)"
          >
            <text>{{ item }}</text>
          </view>
        </view>
      </view>

      <!-- 聊天内容 -->
      <view class="message-list">
        <view 
          v-for="(msg, index) in messages" 
          :key="index" 
          :class="['message-row', msg.role]"
        >
          <!-- AI 头像 -->
          <view v-if="msg.role === 'assistant'" class="avatar assistant">
            <wd-icon name="chat" size="32rpx" color="#fff" />
          </view>

          <view class="msg-body">
            <!-- 消息文本 -->
            <view :class="['msg-content', msg.role]">
              <view class="rich-text" v-html="parseMarkdown(msg.content)"></view>
            </view>

            <!-- 智能卡片 -->
            <view v-if="msg.cards && msg.cards.length > 0" class="cards-wrapper">
              <scroll-view scroll-x class="cards-scroll" :show-scrollbar="false">
                <view class="cards-flex">
                  <view 
                    v-for="(card, cardIndex) in msg.cards" 
                    :key="cardIndex" 
                    class="floating-card"
                    @tap="goToSchoolDetail(card.data)"
                  >
                    <view class="card-header" v-if="card.data && card.data.name">
                      <view class="school-initial">{{ getSchoolInitial(card.data.name) }}</view>
                      <view class="school-main">
                        <text class="name">{{ card.data.name || '未知学校' }}</text>
                        <view class="tags" v-if="card.data.tags && card.data.tags.length > 0">
                          <text v-for="tag in card.data.tags.slice(0, 2)" :key="tag" class="tag-pill">{{ tag }}</text>
                        </view>
                      </view>
                    </view>
                    <view class="card-meta" v-if="card.data.latest_score">
                      <text class="label">最新线</text>
                      <text class="value">{{ card.data.latest_score }}分</text>
                    </view>
                    <view class="card-actions">
                      <view class="action-btn" @tap.stop="addToFavorites(card.data)">
                        <wd-icon name="star" size="24rpx" color="#FFCC00" />
                        <text>收藏</text>
                      </view>
                      <view class="action-btn primary">
                        <text>详情</text>
                        <wd-icon name="arrow-right" size="20rpx" color="#007AFF" />
                      </view>
                    </view>
                  </view>
                </view>
              </scroll-view>
            </view>
          </view>
        </view>

        <!-- 加载状态 -->
        <view v-if="isLoading" class="message-row assistant">
          <view class="avatar assistant">
            <wd-icon name="chat" size="32rpx" color="#fff" />
          </view>
          <view class="msg-body">
            <view class="typing-indicator">
              <view class="dot"></view>
              <view class="dot"></view>
              <view class="dot"></view>
            </view>
          </view>
        </view>
      </view>

      <!-- 占位 -->
      <view class="bottom-padding"></view>
    </scroll-view>

    <!-- 底部悬浮输入框 -->
    <view class="floating-input-bar">
      <view class="input-capsule">
        <input
          class="main-input"
          v-model="inputText"
          placeholder="给研小助发送消息"
          placeholder-style="color: #999"
          :disabled="isLoading"
          confirm-type="send"
          @confirm="sendMessage"
        />
        <view 
          class="send-circle"
          :class="{ active: inputText.trim() && !isLoading }"
          @tap="sendMessage"
        >
          <wd-icon name="arrow-up" size="40rpx" color="#fff" />
        </view>
      </view>
      <text class="bottom-hint">AI 助手可能会犯错，请核实重要信息</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, nextTick, watch } from 'vue'
import { onShow } from '@dcloudio/uni-app'

interface SchoolCardData {
  code?: string
  name: string
  tags?: string[]
  province?: string
  latest_score?: number
}

interface ChatCard {
  type: string
  data: SchoolCardData
}

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  cards?: ChatCard[]
}

interface ChatSession {
  id: string
  title: string
  preview: string
  time: number
  messages: ChatMessage[]
}

// 状态
const messages = ref<ChatMessage[]>([])
const inputText = ref('')
const isLoading = ref(false)
const scrollTop = ref(0)
const currentSessionId = ref<string>('')

// 页面显示时检查是否需要恢复对话
onShow(() => {
  // 检查是否有需要恢复的对话
  const restoreId = uni.getStorageSync('restore_chat_session')
  if (restoreId) {
    restoreSession(restoreId)
    uni.removeStorageSync('restore_chat_session')
  }
})

// 恢复对话
function restoreSession(sessionId: string) {
  try {
    const history: ChatSession[] = uni.getStorageSync('chat_history') || []
    const session = history.find(s => s.id === sessionId)
    if (session) {
      messages.value = session.messages
      currentSessionId.value = session.id
      scrollToBottom()
    }
  } catch (error) {
    console.error('恢复对话失败:', error)
  }
}

// 保存当前对话到历史
function saveCurrentSession() {
  if (messages.value.length === 0) return
  
  try {
    const history: ChatSession[] = uni.getStorageSync('chat_history') || []
    
    // 获取第一条用户消息作为标题
    const firstUserMsg = messages.value.find(m => m.role === 'user')
    const title = firstUserMsg?.content?.slice(0, 30) || 'AI 咨询'
    
    // 获取最后一条 AI 消息作为预览
    const lastAiMsg = [...messages.value].reverse().find(m => m.role === 'assistant')
    const preview = lastAiMsg?.content?.slice(0, 50) || '查看对话记录...'
    
    // 如果是已有对话，更新它
    if (currentSessionId.value) {
      const existingIndex = history.findIndex(s => s.id === currentSessionId.value)
      if (existingIndex >= 0) {
        history[existingIndex] = {
          ...history[existingIndex],
          title,
          preview,
          time: Date.now(),
          messages: [...messages.value]
        }
      }
    } else {
      // 新对话
      const newSession: ChatSession = {
        id: `session_${Date.now()}`,
        title,
        preview,
        time: Date.now(),
        messages: [...messages.value]
      }
      currentSessionId.value = newSession.id
      history.unshift(newSession)
    }
    
    // 只保留最近 50 条对话
    const trimmedHistory = history.slice(0, 50)
    uni.setStorageSync('chat_history', trimmedHistory)
  } catch (error) {
    console.error('保存对话失败:', error)
  }
}

const quickQuestions = [
  '对比北大和清华计算机',
  '380分能上的 985 推荐',
  '金融专硕院校推荐',
  '北京有哪些 211 院校'
]

function sendQuickQuestion(question: string) {
  inputText.value = question
  sendMessage()
}

async function sendMessage() {
  const text = inputText.value.trim()
  if (!text || isLoading.value) return

  messages.value.push({ role: 'user', content: text })
  inputText.value = ''
  scrollToBottom()

  isLoading.value = true
  try {
    const res = await wx.cloud.callFunction({
      name: 'ai_search',
      data: { prompt: text }
    }) as any

    const result = res.result
    if (result.success) {
      // 优先使用后端返回的cards，如果没有则从reply中解析
      let cards: ChatCard[] = []
      if (result.cards && Array.isArray(result.cards) && result.cards.length > 0) {
        cards = result.cards
      } else {
        cards = parseCards(result.reply)
      }
      
      messages.value.push({
        role: 'assistant',
        content: cleanCardTags(result.reply),
        cards: cards
      })
    } else {
      messages.value.push({
        role: 'assistant',
        content: `抱歉，遇到了一些问题：${result.error || '未知错误'}`
      })
    }
  } catch (error: any) {
    messages.value.push({
      role: 'assistant',
      content: `网络连接失败，请稍后重试。`
    })
  } finally {
    isLoading.value = false
    scrollToBottom()
    // 保存对话历史
    saveCurrentSession()
  }
}

function parseCards(content: string): ChatCard[] {
  const cards: ChatCard[] = []
  const cardRegex = /<card\s+type="(\w+)"\s+data='([^']+)'\s*\/>/g
  let match
  while ((match = cardRegex.exec(content)) !== null) {
    try {
      cards.push({ type: match[1], data: JSON.parse(match[2]) })
    } catch (e) {}
  }
  return cards
}

function cleanCardTags(content: string): string {
  if (!content) return ''
  
  // 清理卡片标签
  let cleaned = content.replace(/<card\s+type="\w+"\s+data='[^']+'\s*\/>/g, '')
  
  // 清理DSML工具调用标记
  cleaned = cleaned
    .replace(/<\|DSML\|function_calls\>/g, '')
    .replace(/<\|DSML\|invoke[^>]*>/g, '')
    .replace(/<\|DSML\|parameter[^>]*>.*?<\/\|DSML\|parameter>/g, '')
    .replace(/<\/\|DSML\|function_calls>/g, '')
    .replace(/<\|DSML\|[^>]*>/g, '')
  
  // 只清理DSML标记和多余空行（保留Markdown格式和换行）
  cleaned = cleaned
    .replace(/\n{4,}/g, '\n\n\n') // 4个以上换行合并为3个
    .replace(/[ \t]{3,}/g, ' ') // 3个以上空格/制表符合并为一个
    .replace(/^\s+|\s+$/g, '') // 只清理整体首尾空白，保留所有换行符
    .trim()
  
  return cleaned
}

function parseMarkdown(text: string): string {
  if (!text) return ''
  
  let html = text
    // 清理多余空行（保留合理的段落间距）
    .replace(/\n{4,}/g, '\n\n\n')
    // 标题（带间距）
    .replace(/^### (.*$)/gim, '<h3>$1</h3>')
    .replace(/^## (.*$)/gim, '<h2>$1</h2>')
    .replace(/^# (.*$)/gim, '<h1>$1</h1>')
    // 粗体（必须在斜体之前）
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    // 斜体（避免与列表符号冲突）
    .replace(/(?<!\*)\*([^*\n]+?)\*(?!\*)/g, '<em>$1</em>')
    // 行内代码
    .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')
    // 列表（处理 * 或 - 开头的行）
    .replace(/^[\*\-] (.+)$/gim, '<li>$1</li>')
    // 数字列表
    .replace(/^\d+\. (.+)$/gim, '<li>$1</li>')
  
  // 将连续的列表项包裹在ul中
  html = html.replace(/(<li>.*?<\/li>(?:\s*<li>.*?<\/li>)*)/gs, '<ul>$1</ul>')
  
  // 表格处理（Markdown表格格式：| 列1 | 列2 |）
  const lines = html.split('\n')
  const processedLines: string[] = []
  let currentTable: string[] = []
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const trimmed = line.trim()
    
    // 检测表格行（以 | 开头和结尾，且包含多个 |）
    if (trimmed.match(/^\|.+\|$/) && trimmed.split('|').length > 2) {
      // 跳过分隔行（如 |---|---|）
      if (!trimmed.match(/^\|[\s\-:]+\|$/)) {
        const cells = trimmed.split('|').map(c => c.trim()).filter(c => c)
        if (cells.length > 0) {
          currentTable.push('<tr>' + cells.map(c => `<td>${c}</td>`).join('') + '</tr>')
        }
      }
    } else {
      // 非表格行
      if (currentTable.length > 0) {
        // 结束当前表格
        processedLines.push('<table>' + currentTable.join('') + '</table>')
        currentTable = []
      }
      processedLines.push(line)
    }
  }
  
  // 处理最后一个表格
  if (currentTable.length > 0) {
    processedLines.push('<table>' + currentTable.join('') + '</table>')
  }
  
  html = processedLines.join('\n')
  
  // 段落处理：将连续的非标签文本包裹在p标签中
  // 先按双换行分割段落
  const paragraphs = html.split(/\n\n+/)
  html = paragraphs.map(para => {
    const trimmed = para.trim()
    if (!trimmed) return ''
    // 如果已经是标签（标题、列表、表格），不处理
    if (trimmed.match(/^<(h[1-6]|ul|ol|table|li|tr|td)/)) return trimmed
    // 单行换行转换为<br/>，然后包裹在p中
    const withBreaks = trimmed.replace(/\n/g, '<br/>')
    return `<p>${withBreaks}</p>`
  }).join('')
  
  return html
}

function getSchoolInitial(name: string | undefined): string {
  if (!name || typeof name !== 'string') return '校'
  return name.charAt(0) || '校'
}

function goToSchoolDetail(school: SchoolCardData) {
  uni.navigateTo({
    url: `/subpkg_school/detail?school_code=${school.code || ''}&name=${encodeURIComponent(school.name || '')}`
  })
}

// 添加到收藏
function addToFavorites(school: SchoolCardData) {
  try {
    let favorites: SchoolCardData[] = uni.getStorageSync('fav_schools') || []
    
    // 检查是否已收藏
    const exists = favorites.some(s => s.name === school.name)
    if (exists) {
      uni.showToast({
        title: '已在收藏中',
        icon: 'none'
      })
      return
    }
    
    // 添加到收藏
    favorites.unshift({
      code: school.code,
      name: school.name,
      tags: school.tags,
      province: school.province
    })
    
    // 只保留最近 100 个收藏
    favorites = favorites.slice(0, 100)
    uni.setStorageSync('fav_schools', favorites)
    
    uni.showToast({
      title: '已收藏',
      icon: 'success'
    })
  } catch (error) {
    console.error('收藏失败:', error)
    uni.showToast({
      title: '收藏失败',
      icon: 'none'
    })
  }
}

// 开始新对话
function startNewChat() {
  if (messages.value.length > 0) {
    saveCurrentSession()
  }
  messages.value = []
  currentSessionId.value = ''
}

function scrollToBottom() {
  nextTick(() => {
    scrollTop.value = scrollTop.value >= 99999 ? 100000 : 99999
  })
}

function loadMoreHistory() {}
</script>

<style lang="scss" scoped>
.chat-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background-color: #F7F7F8;
}

// 顶部操作栏
.top-action-bar {
  display: flex;
  justify-content: flex-end;
  padding: 16rpx 32rpx;
  background: rgba(247, 247, 248, 0.9);
  backdrop-filter: blur(20px);
}

.new-chat-btn {
  display: flex;
  align-items: center;
  gap: 8rpx;
  padding: 12rpx 24rpx;
  background: #FFFFFF;
  border-radius: 20rpx;
  box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.05);
  
  text {
    font-size: 26rpx;
    color: #007AFF;
    font-weight: 500;
  }
  
  &:active {
    background: #F2F2F7;
  }
}

.message-scroll {
  flex: 1;
  width: 100%;
}

.bottom-padding {
  height: 240rpx; // 为底部输入框留出空间
}

// 欢迎页面
.welcome-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 120rpx 40rpx 60rpx;
}

.ai-brand {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 80rpx;
  
  .brand-logo-img {
    width: 140rpx;
    height: 140rpx;
    border-radius: 32rpx;
    margin-bottom: 24rpx;
    box-shadow: 0 8rpx 24rpx rgba(0,0,0,0.05);
  }
  
  .brand-name {
    font-size: 44rpx;
    font-weight: 600;
    color: #1D1D1F;
    margin-bottom: 8rpx;
  }
  
  .brand-tagline {
    font-size: 28rpx;
    color: #86868B;
  }
}

.quick-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20rpx;
  width: 100%;
}

.quick-item {
  background: #FFFFFF;
  border: 1rpx solid rgba(0,0,0,0.05);
  padding: 24rpx;
  border-radius: 20rpx;
  box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.02);
  
  text {
    font-size: 26rpx;
    color: #333;
    line-height: 1.4;
  }
  
  &:active {
    background: #F2F2F7;
  }
}

// 消息列表
.message-list {
  padding: 40rpx 32rpx;
}

.message-row {
  display: flex;
  margin-bottom: 48rpx;
  
  &.user {
    flex-direction: row-reverse;
  }
}

.avatar {
  width: 64rpx;
  height: 64rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  
  &.assistant {
    background: #10A37F; // ChatGPT Green
    margin-right: 24rpx;
  }
}

.msg-body {
  max-width: 85%;
  display: flex;
  flex-direction: column;
}

.msg-content {
  &.assistant {
    padding: 8rpx 0;
    
    .rich-text {
      font-size: 30rpx;
      line-height: 1.7;
      color: #374151;
    }
  }
  
  &.user {
    background: #000000;
    color: #fff;
    padding: 16rpx 32rpx;
    border-radius: 36rpx;
    box-shadow: 0 4rpx 12rpx rgba(0,0,0,0.05);
    
    .rich-text {
      font-size: 30rpx;
      line-height: 1.5;
    }
  }
}

.rich-text {
  word-break: break-word;
  line-height: 1.7;
  
  // 段落
  :deep(p) {
    margin: 16rpx 0;
    line-height: 1.7;
    &:first-child { margin-top: 0; }
    &:last-child { margin-bottom: 0; }
  }
  
  // 标题
  :deep(h1) {
    font-size: 36rpx;
    font-weight: 700;
    margin: 32rpx 0 16rpx;
    color: #1D1D1F;
    line-height: 1.4;
  }
  :deep(h2) {
    font-size: 32rpx;
    font-weight: 600;
    margin: 28rpx 0 12rpx;
    color: #1D1D1F;
    line-height: 1.4;
  }
  :deep(h3) {
    font-size: 30rpx;
    font-weight: 600;
    margin: 24rpx 0 12rpx;
    color: #1D1D1F;
    line-height: 1.4;
  }
  
  // 列表
  :deep(ul), :deep(ol) {
    margin: 16rpx 0;
    padding-left: 32rpx;
    list-style-type: disc;
  }
  :deep(li) {
    margin: 8rpx 0;
    line-height: 1.6;
  }
  
  // 表格
  :deep(table) {
    width: 100%;
    margin: 24rpx 0;
    border-collapse: collapse;
    font-size: 26rpx;
    background: #fff;
    border-radius: 12rpx;
    overflow: hidden;
    box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.04);
  }
  :deep(tr) {
    border-bottom: 1rpx solid #F2F2F7;
    &:last-child { border-bottom: none; }
  }
  :deep(td) {
    padding: 16rpx 20rpx;
    text-align: left;
    &:first-child {
      font-weight: 600;
      color: #1D1D1F;
    }
  }
  
  // 文本样式
  :deep(strong) {
    font-weight: 600;
    color: #1D1D1F;
  }
  :deep(em) {
    font-style: italic;
    color: #666;
  }
  :deep(.inline-code) {
    background: #F2F2F7;
    padding: 4rpx 12rpx;
    border-radius: 6rpx;
    font-family: 'Monaco', 'Menlo', monospace;
    font-size: 24rpx;
    color: #007AFF;
  }
}

// 打字机
.typing-indicator {
  display: flex;
  gap: 8rpx;
  padding: 20rpx 0;
  
  .dot {
    width: 12rpx;
    height: 12rpx;
    background: #9ca3af;
    border-radius: 50%;
    animation: bounce 1.4s infinite ease-in-out;
    &:nth-child(1) { animation-delay: 0s; }
    &:nth-child(2) { animation-delay: 0.2s; }
    &:nth-child(3) { animation-delay: 0.4s; }
  }
}

@keyframes bounce {
  0%, 80%, 100% { transform: scale(0); }
  40% { transform: scale(1); }
}

// 悬浮卡片
.cards-wrapper {
  margin-top: 24rpx;
  width: calc(100vw - 120rpx);
}

.cards-scroll {
  white-space: nowrap;
}

.cards-flex {
  display: inline-flex;
  gap: 20rpx;
  padding: 10rpx 4rpx;
}

.floating-card {
  width: 320rpx;
  background: #FFFFFF;
  border-radius: 24rpx;
  padding: 24rpx;
  box-shadow: 0 8rpx 24rpx rgba(0,0,0,0.06);
  display: flex;
  flex-direction: column;
  
  .card-header {
    display: flex;
    gap: 16rpx;
    margin-bottom: 20rpx;
  }
  
  .school-initial {
    width: 64rpx;
    height: 64rpx;
    background: #F2F2F7;
    border-radius: 12rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 600;
    color: #007AFF;
  }
  
  .school-main {
    flex: 1;
    overflow: hidden;
    .name { font-size: 28rpx; font-weight: 600; color: #1D1D1F; display: block; overflow: hidden; text-overflow: ellipsis; }
    .tags { display: flex; gap: 8rpx; margin-top: 4rpx; }
    .tag-pill { font-size: 20rpx; color: #86868B; background: #F5F5F7; padding: 2rpx 10rpx; border-radius: 6rpx; }
  }
  
  .card-meta {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16rpx 0;
    border-top: 1rpx solid #F2F2F7;
    .label { font-size: 24rpx; color: #86868B; }
    .value { font-size: 28rpx; font-weight: 600; color: #FF3B30; }
  }
  
  .card-actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16rpx;
    margin-top: 16rpx;
  }
  
  .action-btn {
    display: flex;
    align-items: center;
    gap: 6rpx;
    padding: 10rpx 16rpx;
    background: #F5F5F7;
    border-radius: 12rpx;
    
    text {
      font-size: 22rpx;
      color: #86868B;
      font-weight: 500;
    }
    
    &.primary {
      background: transparent;
      text { color: #007AFF; }
    }
    
    &:active {
      opacity: 0.7;
    }
  }
}

// 底部悬浮输入栏
.floating-input-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 0 32rpx calc(40rpx + env(safe-area-inset-bottom));
  background: transparent;
  pointer-events: none; // 让点击穿透到底层列表
}

.input-capsule {
  pointer-events: auto; // 恢复点击
  background: #FFFFFF;
  height: 100rpx;
  border-radius: 50rpx;
  display: flex;
  align-items: center;
  padding: 0 12rpx 0 40rpx;
  box-shadow: 0 8rpx 32rpx rgba(0,0,0,0.12);
  border: 1rpx solid rgba(0,0,0,0.05);
}

.main-input {
  flex: 1;
  height: 100rpx;
  font-size: 30rpx;
  color: #1D1D1F;
}

.send-circle {
  width: 76rpx;
  height: 76rpx;
  background: #E5E5EA;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
  
  &.active {
    background: #000000;
  }
  
  &:active {
    transform: scale(0.92);
  }
}

.bottom-hint {
  display: block;
  text-align: center;
  font-size: 20rpx;
  color: #C7C7CC;
  margin-top: 16rpx;
}
</style>
