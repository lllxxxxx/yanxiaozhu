<template>
  <view class="study-page">
    <!-- 考研倒计时 (Minimalist Header) -->
    <view class="countdown-section">
      <view class="glass-card">
        <view class="card-top">
          <text class="label">2026 考研倒计时</text>
          <view class="edit-pill" @tap="showDatePicker = true">
            <wd-icon name="edit-1" size="24rpx" color="#86868B" />
          </view>
        </view>
        <view class="days-row">
          <text class="number">{{ countdownDays }}</text>
          <text class="unit">DAYS</text>
        </view>
        <view class="target-row">
          <text>目标：{{ targetDateText }}</text>
        </view>
      </view>
    </view>

    <!-- AI 工具格 (Card Grid) -->
    <view class="tools-grid-section">
      <view class="section-header">
        <text class="section-title">AI 助攻</text>
      </view>
      <view class="tools-grid">
        <view class="tool-card" @tap="showPlanDialog = true">
          <view class="icon-box blue">
            <wd-icon name="calendar" size="48rpx" color="#007AFF" />
          </view>
          <view class="tool-info">
            <text class="name">复习计划</text>
            <text class="desc">智能定制月度表</text>
          </view>
        </view>

        <view class="tool-card" @tap="goToInterview">
          <view class="icon-box green">
            <wd-icon name="chat" size="48rpx" color="#10A37F" />
          </view>
          <view class="tool-info">
            <text class="name">模拟面试</text>
            <text class="desc">导师角色对练</text>
          </view>
        </view>

        <view class="tool-card" @tap="showEssayDialog = true">
          <view class="icon-box orange">
            <wd-icon name="edit" size="48rpx" color="#FF9500" />
          </view>
          <view class="tool-info">
            <text class="name">作文批改</text>
            <text class="desc">AI 润色与评分</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 结果展示区 -->
    <view class="result-area" v-if="planResult || essayResult">
      <!-- 复习计划结果 -->
      <view class="result-card" v-if="planResult">
        <view class="result-head">
          <text>专属复习计划</text>
          <view class="head-right">
            <wd-icon name="copy" size="32rpx" color="#86868B" @tap="copyPlan" />
            <wd-icon name="close" size="32rpx" color="#86868B" @tap="planResult = ''" />
          </view>
        </view>
        <view class="result-body markdown-style" v-html="parseMarkdown(planResult)"></view>
      </view>

      <!-- 作文批改结果 -->
      <view class="result-card" v-if="essayResult">
        <view class="result-head">
          <text>作文批改反馈</text>
          <view class="score-pill" v-if="essayResult.score">{{ essayResult.score }}分</view>
          <wd-icon name="close" size="32rpx" color="#86868B" @tap="essayResult = null" />
        </view>
        <view class="result-body">
          <view class="feedback-item">
            <text class="f-label">AI 润色建议</text>
            <text class="f-content">{{ essayResult.corrected }}</text>
          </view>
          <view class="feedback-item">
            <text class="f-label">核心改进点</text>
            <text class="f-content">{{ essayResult.suggestions }}</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 弹窗容器 -->
    <wd-popup v-model="showPlanDialog" position="bottom" custom-style="border-radius: 32rpx 32rpx 0 0">
      <view class="popup-form">
        <view class="popup-title">生成复习计划</view>
        <view class="form-group">
          <text class="label">每日投入时长 (小时)</text>
          <input v-model="planForm.hours" type="number" class="p-input" placeholder="例如: 6" />
        </view>
        <view class="form-group">
          <text class="label">当前薄弱环节</text>
          <textarea v-model="planForm.condition" class="p-textarea" placeholder="例如: 数学基础不牢, 英语阅读慢" />
        </view>
        <view class="btn-group">
          <view class="main-btn" @tap="generatePlan" :class="{ loading: isGeneratingPlan }">
            {{ isGeneratingPlan ? '正在构思中...' : '开始生成' }}
          </view>
        </view>
      </view>
    </wd-popup>

    <wd-popup v-model="showEssayDialog" position="bottom" custom-style="border-radius: 32rpx 32rpx 0 0">
      <view class="popup-form">
        <view class="popup-title">英语作文批改</view>
        <view class="form-group">
          <text class="label">粘贴您的文章</text>
          <textarea v-model="essayForm.content" class="p-textarea large" placeholder="在此粘贴英语作文内容..." />
        </view>
        <view class="btn-group">
          <view class="main-btn black" @tap="correctEssay" :class="{ loading: isCorrectingEssay }">
            {{ isCorrectingEssay ? '正在审阅中...' : '提交批改' }}
          </view>
        </view>
      </view>
    </wd-popup>

    <!-- 日期选择器 -->
    <wd-popup v-model="showDatePicker" position="bottom" custom-style="border-radius: 32rpx 32rpx 0 0">
      <view class="popup-form">
        <view class="popup-title">设置考试日期</view>
        <picker mode="date" :value="targetDate" @change="onDateChange">
          <view class="date-selector">
            <text>{{ targetDate }}</text>
            <wd-icon name="arrow-right" size="32rpx" color="#86868B" />
          </view>
        </picker>
        <view class="btn-group">
          <view class="main-btn" @tap="saveTargetDate">确定修改</view>
        </view>
      </view>
    </wd-popup>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'

const targetDate = ref('2026-12-23')
const showDatePicker = ref(false)
const showPlanDialog = ref(false)
const showEssayDialog = ref(false)
const isGeneratingPlan = ref(false)
const isCorrectingEssay = ref(false)
const planResult = ref('')
const essayResult = ref<any>(null)

const planForm = ref({ hours: '6', condition: '' })
const essayForm = ref({ content: '' })

const countdownDays = computed(() => {
  const diff = new Date(targetDate.value).getTime() - new Date().getTime()
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)))
})

const targetDateText = computed(() => {
  const d = new Date(targetDate.value)
  return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`
})

onMounted(() => {
  const saved = uni.getStorageSync('target_exam_date')
  if (saved) targetDate.value = saved
})

function onDateChange(e: any) { targetDate.value = e.detail.value }

function saveTargetDate() {
  uni.setStorageSync('target_exam_date', targetDate.value)
  showDatePicker.value = false
  uni.showToast({ title: '已更新' })
}

async function generatePlan() {
  if (!planForm.value.hours || !planForm.value.condition) return
  isGeneratingPlan.value = true
  planResult.value = ''
  try {
    const res = await wx.cloud.callFunction({
      name: 'ai_search',
      data: { prompt: `请为考研学生生成一份月度复习计划。投入时长: ${planForm.value.hours}h/天, 情况: ${planForm.value.condition}。使用简洁的 Markdown 格式。` }
    }) as any
    if (res.result.success) {
      planResult.value = res.result.reply
      showPlanDialog.value = false
    }
  } finally {
    isGeneratingPlan.value = false
  }
}

async function correctEssay() {
  if (!essayForm.value.content.trim()) return
  isCorrectingEssay.value = true
  essayResult.value = null
  try {
    const res = await wx.cloud.callFunction({
      name: 'ai_search',
      data: { prompt: `请批改此英语作文并以 JSON 格式返回 {score:数字, corrected:润色文本, suggestions:改进建议}。内容：${essayForm.value.content}` }
    }) as any
    if (res.result.success) {
      const match = res.result.reply.match(/\{[\s\S]*\}/)
      essayResult.value = match ? JSON.parse(match[0]) : { corrected: res.result.reply, suggestions: '见详细分析' }
      showEssayDialog.value = false
    }
  } finally {
    isCorrectingEssay.value = false
  }
}

function parseMarkdown(text: string) {
  return text.replace(/^# (.*$)/gm, '<view class="h1">$1</view>')
             .replace(/^## (.*$)/gm, '<view class="h2">$1</view>')
             .replace(/\*\*(.*?)\*\*/g, '<text class="bold">$1</text>')
             .replace(/\n/g, '<br/>')
}

function copyPlan() {
  uni.setClipboardData({ data: planResult.value, success: () => uni.showToast({ title: '已复制' }) })
}

function goToInterview() { uni.navigateTo({ url: '/pages/study/interview' }) }
</script>

<style lang="scss" scoped>
.study-page {
  min-height: 100vh;
  background-color: #F7F7F8;
  padding: 32rpx;
}

.countdown-section {
  margin-bottom: 48rpx;
}

.glass-card {
  background: #FFFFFF;
  border-radius: 32rpx;
  padding: 48rpx;
  box-shadow: 0 8rpx 32rpx rgba(0,0,0,0.03);
  display: flex;
  flex-direction: column;
  align-items: center;
}

.card-top {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 40rpx;
  .label { font-size: 26rpx; color: #86868B; font-weight: 500; letter-spacing: 2rpx; }
  .edit-pill { padding: 8rpx 16rpx; background: #F2F2F7; border-radius: 20rpx; }
}

.days-row {
  display: flex;
  align-items: baseline;
  margin-bottom: 12rpx;
  .number { font-size: 100rpx; font-weight: 700; color: #1D1D1F; margin-right: 12rpx; }
  .unit { font-size: 24rpx; font-weight: 600; color: #86868B; letter-spacing: 4rpx; }
}

.target-row {
  font-size: 24rpx;
  color: #C7C7CC;
}

.section-header {
  margin-bottom: 24rpx;
  .section-title { font-size: 32rpx; font-weight: 600; color: #1D1D1F; }
}

.tools-grid {
  display: grid;
  grid-template-columns: repeat(1, 1fr);
  gap: 24rpx;
}

.tool-card {
  background: #FFFFFF;
  border-radius: 24rpx;
  padding: 32rpx;
  display: flex;
  align-items: center;
  gap: 32rpx;
  box-shadow: 0 4rpx 12rpx rgba(0,0,0,0.02);
  
  &:active { background: #F9F9FB; }
}

.icon-box {
  width: 96rpx;
  height: 96rpx;
  border-radius: 24rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  
  &.blue { background: #E8F4FD; }
  &.green { background: #E7F6F2; }
  &.orange { background: #FFF4E5; }
}

.tool-info {
  .name { font-size: 30rpx; font-weight: 600; color: #1D1D1F; display: block; margin-bottom: 4rpx; }
  .desc { font-size: 24rpx; color: #86868B; }
}

.result-card {
  background: #FFFFFF;
  border-radius: 24rpx;
  margin-top: 32rpx;
  padding: 32rpx;
  box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.02);
}

.result-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24rpx;
  font-size: 28rpx;
  font-weight: 600;
  color: #1D1D1F;
  
  .head-right { display: flex; gap: 24rpx; }
}

.score-pill { background: #000; color: #fff; font-size: 22rpx; padding: 4rpx 16rpx; border-radius: 20rpx; }

.result-body {
  font-size: 28rpx;
  line-height: 1.6;
  color: #3A3A3C;
}

.feedback-item {
  margin-bottom: 24rpx;
  .f-label { font-size: 24rpx; font-weight: 600; color: #86868B; display: block; margin-bottom: 8rpx; }
  .f-content { font-size: 28rpx; color: #1D1D1F; line-height: 1.6; }
}

// 弹窗表单
.popup-form {
  padding: 48rpx 40rpx calc(40rpx + env(safe-area-inset-bottom));
}

.popup-title { font-size: 36rpx; font-weight: 600; color: #1D1D1F; margin-bottom: 48rpx; }

.form-group {
  margin-bottom: 32rpx;
  .label { font-size: 26rpx; color: #86868B; display: block; margin-bottom: 16rpx; }
}

.p-input { height: 88rpx; background: #F2F2F7; border-radius: 20rpx; padding: 0 32rpx; font-size: 30rpx; }
.p-textarea { width: 100%; height: 200rpx; background: #F2F2F7; border-radius: 24rpx; padding: 24rpx; font-size: 28rpx; line-height: 1.5; }
.p-textarea.large { height: 400rpx; }

.date-selector {
  height: 88rpx; background: #F2F2F7; border-radius: 20rpx; display: flex; align-items: center; justify-content: space-between; padding: 0 32rpx; font-size: 30rpx;
}

.btn-group {
  margin-top: 60rpx;
  .main-btn {
    height: 100rpx; background: #007AFF; color: #fff; border-radius: 50rpx; display: flex; align-items: center; justify-content: center; font-size: 32rpx; font-weight: 600;
    &.black { background: #000; }
    &:active { opacity: 0.9; transform: scale(0.98); }
  }
}
</style>
