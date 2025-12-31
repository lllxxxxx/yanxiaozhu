<template>
  <view class="detail-page">
    <!-- 顶部 Header (Card UI) -->
    <view class="header-card">
      <view class="header-main">
        <view class="school-logo-large">
          <text>{{ schoolInfo.name?.charAt(0) || '校' }}</text>
        </view>
        <view class="school-info-top">
          <text class="name">{{ schoolInfo.name || '加载中...' }}</text>
          <view class="tags">
            <text v-for="tag in (schoolInfo.tags || [])" :key="tag" class="tag-pill">{{ tag }}</text>
          </view>
          <text class="location">{{ schoolInfo.province }} · {{ schoolInfo.city }}</text>
        </view>
      </view>
      
      <!-- 操作栏 -->
      <view class="header-actions">
        <view class="action-btn" :class="{ active: isFavorited }" @tap="toggleFavorite">
          <wd-icon :name="isFavorited ? 'star-fill' : 'star'" size="28rpx" :color="isFavorited ? '#FFCC00' : '#86868B'" />
          <text>{{ isFavorited ? '已收藏' : '收藏' }}</text>
        </view>
        <view class="action-btn" :class="{ active: isInCompare }" @tap="addToCompare">
          <wd-icon :name="isInCompare ? 'check' : 'compare'" size="28rpx" />
          <text>{{ isInCompare ? '已对比' : '对比' }}</text>
        </view>
        <view class="action-btn share" open-type="share">
          <wd-icon name="share" size="28rpx" />
          <text>分享</text>
        </view>
      </view>
    </view>

    <!-- Tab 切换 -->
    <view class="tab-nav">
      <view 
        v-for="(tab, index) in tabs" 
        :key="index" 
        class="nav-item"
        :class="{ active: currentTab === index }"
        @tap="currentTab = index"
      >
        <text>{{ tab }}</text>
        <view class="active-line"></view>
      </view>
    </view>

    <!-- 内容滚动区 -->
    <scroll-view class="detail-scroll" scroll-y>
      <view class="scroll-content">
        
        <!-- 学校概况 -->
        <view v-if="currentTab === 0" class="tab-pane">
          <view class="white-card">
            <view class="card-title">学校简介</view>
            <text class="card-desc">{{ schoolInfo.desc || '正在获取院校详细介绍...' }}</text>
          </view>
          
          <view class="white-card ai-summary" v-if="aiSummary">
            <view class="card-title">
              <text>AI 招生点评</text>
              <view class="ai-tag">AI</view>
            </view>
            <view class="ai-content">
              <text>{{ cleanAISummary(aiSummary) }}</text>
            </view>
          </view>
        </view>

        <!-- 分数线详情 -->
        <view v-if="currentTab === 1" class="tab-pane">
          <view v-if="isLoadingScores" class="loading-box">
            <wd-loading />
            <text>加载历史数据...</text>
          </view>

          <view v-else-if="scoreData">
            <!-- 专业信息头 -->
            <view class="major-header-card">
              <view class="major-title">{{ scoreData.major_name }}</view>
              <view class="major-sub">{{ scoreData.college }} · {{ scoreData.type }}</view>
              
              <view class="subject-grid">
                <view class="subject-tag" v-for="s in scoreData.exam_subjects" :key="s">{{ s }}</view>
              </view>
            </view>

            <!-- 核心数据格 (Grid UI) -->
            <view class="data-grid-container">
              <view class="grid-card">
                <view class="grid-item">
                  <text class="g-val">{{ getLatestScore('total') }}</text>
                  <text class="g-lbl">最新总分线</text>
                </view>
                <view class="grid-item">
                  <text class="g-val">{{ getLatestScore('english') }}</text>
                  <text class="g-lbl">英语单科</text>
                </view>
                <view class="grid-item">
                  <text class="g-val">{{ getLatestScore('politics') }}</text>
                  <text class="g-lbl">政治单科</text>
                </view>
                <view class="grid-item">
                  <text class="g-val">{{ getLatestScore('pro_course') }}</text>
                  <text class="g-lbl">专业课</text>
                </view>
              </view>
            </view>

            <!-- 趋势图卡片 -->
            <view class="white-card chart-card" v-if="chartData && chartData.categories.length > 0">
              <view class="card-title">分数线趋势</view>
              <ScoreLineChart
                :chartData="chartData"
                :colors="['#007AFF', '#FF9500', '#34C759']"
                canvasId="detailChart"
              />
            </view>

            <!-- 历年详情 (List instead of Table) -->
            <view class="white-card history-card">
              <view class="card-title">历年详情</view>
              <view class="history-list">
                <view 
                  v-for="s in sortedHistoryScores" 
                  :key="s.year" 
                  class="history-item"
                >
                  <view class="h-year">{{ s.year }}</view>
                  <view class="h-main">
                    <text class="h-total">{{ s.total || '-' }}分</text>
                    <text class="h-subs">
                      政:{{ s.politics || '-' }} 
                      外:{{ s.english || '-' }} 
                      <text v-if="s.math">数:{{ s.math }} </text>
                      专:{{ s.pro_course || '-' }}
                    </text>
                  </view>
                </view>
              </view>
            </view>
          </view>

          <view v-else class="empty-box">未查询到该专业分数线</view>
        </view>

        <!-- 录取预测 -->
        <view v-if="currentTab === 2" class="tab-pane">
          <view class="white-card predict-card">
            <view class="card-title">概率测算</view>
            <view class="predict-input-row">
              <input type="number" v-model="predictScore" placeholder="输入你的预估分数" class="p-input" />
              <view class="p-btn" @tap="doPrediction">开始预测</view>
            </view>
            
            <view v-if="predictResult" class="predict-outcome">
              <view class="prob-circle">
                <text class="p-num">{{ predictResult.probability }}%</text>
                <text class="p-txt">录取概率</text>
              </view>
              <view class="suggestion-box" :class="predictResult.suggestion">
                {{ predictResult.suggestion }}
              </view>
            </view>
          </view>
        </view>

      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'

interface SchoolInfo {
  code?: string
  name: string
  province?: string
  city?: string
  tags?: string[]
  desc?: string
}

interface ScoreRecord {
  year: number
  total: number
  politics?: number
  english?: number
  math?: number
  pro_course?: number
}

interface ScoreData {
  school_code: string
  major_name: string
  type: string
  college?: string
  exam_subjects?: string[]
  history_scores: ScoreRecord[]
}

const schoolCode = ref('')
const majorCode = ref('')
const schoolName = ref('')

const tabs = ['院校概况', '分数趋势', '录取测算']
const currentTab = ref(0)
const schoolInfo = ref<SchoolInfo>({ name: '' })
const scoreData = ref<ScoreData | null>(null)
const isLoadingScores = ref(false)
const predictScore = ref('')
const predictResult = ref<any>(null)
const aiSummary = ref('')
const isInCompare = ref(false)
const isFavorited = ref(false)
const chartData = ref<any>(null)

// 计算属性：排序后的历史分数
const sortedHistoryScores = computed(() => {
  if (!scoreData.value?.history_scores) return []
  return [...scoreData.value.history_scores]
    .filter(s => s && s.year)
    .sort((a, b) => b.year - a.year) // 按年份降序（最新的在前）
})

// 获取最新有效分数
function getLatestScore(field: 'total' | 'english' | 'politics' | 'pro_course'): string | number {
  if (!scoreData.value?.history_scores) return '-'
  const validScores = scoreData.value.history_scores.filter(s => s && s[field] && s[field] > 0)
  if (validScores.length === 0) return '-'
  // 按年份降序，取最新的
  validScores.sort((a, b) => b.year - a.year)
  return validScores[0][field] || '-'
}

onMounted(() => {
  const pages = getCurrentPages()
  const options = (pages[pages.length - 1] as any).options || {}
  
  schoolCode.value = options.school_code || ''
  majorCode.value = options.major_code || ''
  schoolName.value = decodeURIComponent(options.name || '')
  
  schoolInfo.value.name = schoolName.value
  
  loadSchoolInfo() // loadSchoolInfo 内部会处理分数数据加载
  checkCompareStatus()
  checkFavoriteStatus()
})

// 检查收藏状态
function checkFavoriteStatus() {
  try {
    const favorites = uni.getStorageSync('fav_schools') || []
    isFavorited.value = favorites.some((s: any) => 
      s.code === schoolCode.value || s.name === schoolName.value
    )
  } catch (error) {
    console.error('检查收藏状态失败:', error)
  }
}

// 切换收藏
function toggleFavorite() {
  try {
    let favorites = uni.getStorageSync('fav_schools') || []
    
    const existingIndex = favorites.findIndex((s: any) => 
      s.code === schoolCode.value || s.name === schoolInfo.value.name
    )
    
    if (existingIndex >= 0) {
      // 取消收藏
      favorites.splice(existingIndex, 1)
      isFavorited.value = false
      uni.showToast({
        title: '已取消收藏',
        icon: 'success'
      })
    } else {
      // 添加收藏
      favorites.unshift({
        code: schoolCode.value,
        name: schoolInfo.value.name,
        tags: schoolInfo.value.tags,
        province: schoolInfo.value.province
      })
      isFavorited.value = true
      uni.showToast({
        title: '已收藏',
        icon: 'success'
      })
    }
    
    uni.setStorageSync('fav_schools', favorites)
  } catch (error) {
    console.error('收藏操作失败:', error)
    uni.showToast({
      title: '操作失败',
      icon: 'none'
    })
  }
}

async function loadSchoolInfo() {
  try {
    const res = await wx.cloud.callFunction({
      name: 'data_api',
      data: { action: 'getSchools', params: { page: 1, pageSize: 1000 } }
    }) as any
    if (res.result.success) {
      const school = res.result.data.find((s: any) => s.code === schoolCode.value)
      if (school) {
        schoolInfo.value = school
        
        // 如果没有 major_code，尝试使用 top_major 的 major_code
        if (!majorCode.value && school.top_major && school.top_major.major_code) {
          majorCode.value = school.top_major.major_code
          loadScoreData() // 加载分数数据
        } else if (majorCode.value) {
          loadScoreData() // 如果有 major_code，直接加载
        }
        
        loadAISummary()
      }
    }
  } catch (e) {
    console.error('加载学校信息失败:', e)
  }
}

async function loadAISummary() {
  if (!schoolInfo.value.name) return
  try {
    const res = await wx.cloud.callFunction({
      name: 'ai_search',
      data: { prompt: `总结${schoolInfo.value.name}的考研招生特色，字数150左右。` }
    }) as any
    if (res.result.success) {
      // 清理 AI 返回内容中的 card 标签
      aiSummary.value = cleanAISummary(res.result.reply)
    }
  } catch (e) {}
}

// 清理 AI 内容中的 card 标签
function cleanAISummary(text: string): string {
  if (!text) return ''
  // 移除 <card> 标签及其内容
  return text.replace(/<card\s+type="\w+"\s+data='[^']+'\s*\/>/g, '').trim()
}

async function loadScoreData() {
  isLoadingScores.value = true
  try {
    const res = await wx.cloud.callFunction({
      name: 'data_api',
      data: { action: 'getScoreTrend', params: { school_code: schoolCode.value, major_code: majorCode.value } }
    }) as any
    if (res.result.success) {
      scoreData.value = res.result.data
      generateChartData()
    }
  } finally {
    isLoadingScores.value = false
  }
}

function generateChartData() {
  if (!scoreData.value?.history_scores) return
  
  // 过滤掉无效数据（total 为 null 或 0）
  const validScores = scoreData.value.history_scores.filter(s => s && s.total && s.total > 0)
  if (validScores.length === 0) return
  
  // 按年份升序排序
  const sorted = [...validScores].sort((a, b) => a.year - b.year)
  
  chartData.value = {
    categories: sorted.map(s => s.year.toString()),
    series: [
      { 
        name: '总分线', 
        data: sorted.map(s => s.total || 0)
      },
      {
        name: '英语线',
        data: sorted.map(s => s.english || 0)
      },
      {
        name: '政治线',
        data: sorted.map(s => s.politics || 0)
      }
    ]
  }
}

function checkCompareStatus() {
  const list = uni.getStorageSync('compare_schools') || []
  isInCompare.value = list.some((s: any) => s.code === schoolCode.value)
}

function addToCompare() {
  let list = uni.getStorageSync('compare_schools') || []
  const idx = list.findIndex((s: any) => s.code === schoolCode.value)
  if (idx >= 0) {
    list.splice(idx, 1)
    isInCompare.value = false
    uni.showToast({ title: '已取消对比', icon: 'none' })
  } else {
    if (list.length >= 2) list.shift()
    list.push({ code: schoolCode.value, name: schoolInfo.value.name, tags: schoolInfo.value.tags, major_code: majorCode.value })
    isInCompare.value = true
    uni.showToast({ title: '已加入对比', icon: 'none' })
  }
  uni.setStorageSync('compare_schools', list)
}

async function doPrediction() {
  const score = parseInt(predictScore.value)
  if (!score) return
  const avg = scoreData.value?.history_scores[0]?.total || 350
  const prob = score > avg ? 85 : 45
  predictResult.value = {
    probability: prob,
    suggestion: prob > 80 ? '建议冲刺' : '稳妥选择'
  }
}
</script>

<style lang="scss" scoped>
.detail-page {
  background: #F7F7F8;
  min-height: 100vh;
}

.header-card {
  background: #fff;
  padding: 40rpx 32rpx;
  box-shadow: 0 4rpx 12rpx rgba(0,0,0,0.03);
}

.header-main {
  display: flex;
  gap: 32rpx;
  align-items: center;
  margin-bottom: 40rpx;
}

.school-logo-large {
  width: 140rpx;
  height: 140rpx;
  background: #F2F2F7;
  border-radius: 32rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  text { font-size: 64rpx; font-weight: 600; color: #007AFF; }
}

.school-info-top {
  flex: 1;
  .name { font-size: 40rpx; font-weight: 600; color: #1D1D1F; display: block; margin-bottom: 12rpx; }
  .location { font-size: 26rpx; color: #86868B; }
}

.tags {
  display: flex;
  gap: 12rpx;
  margin-bottom: 12rpx;
  .tag-pill { font-size: 22rpx; color: #007AFF; background: #E8F4FD; padding: 4rpx 16rpx; border-radius: 8rpx; }
}

.header-actions {
  display: flex;
  gap: 20rpx;
  
  .action-btn {
    flex: 1;
    height: 72rpx;
    background: #F2F2F7;
    border-radius: 36rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8rpx;
    font-size: 26rpx;
    color: #1D1D1F;
    
    &.active { color: #fff; background: #007AFF; }
  }
}

.tab-nav {
  display: flex;
  background: #fff;
  border-bottom: 1rpx solid rgba(0,0,0,0.05);
  position: sticky;
  top: 0;
  z-index: 10;
}

.nav-item {
  flex: 1;
  height: 88rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28rpx;
  color: #86868B;
  position: relative;
  
  &.active {
    color: #1D1D1F;
    font-weight: 600;
    .active-line {
      position: absolute;
      bottom: 0;
      width: 40rpx;
      height: 6rpx;
      background: #007AFF;
      border-radius: 3rpx;
    }
  }
}

.detail-scroll {
  height: calc(100vh - 420rpx);
}

.scroll-content {
  padding: 32rpx;
}

.white-card {
  background: #fff;
  border-radius: 24rpx;
  padding: 32rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.02);
}

.card-title {
  font-size: 32rpx;
  font-weight: 600;
  color: #1D1D1F;
  margin-bottom: 24rpx;
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.card-desc {
  font-size: 28rpx;
  color: #3A3A3C;
  line-height: 1.8;
}

.ai-tag {
  font-size: 20rpx;
  color: #fff;
  background: #10A37F;
  padding: 4rpx 12rpx;
  border-radius: 6rpx;
}

.ai-content {
  background: #F7F7F8;
  padding: 24rpx;
  border-radius: 16rpx;
  font-size: 28rpx;
  color: #374151;
  line-height: 1.8;
  white-space: pre-wrap;
  word-break: break-word;
  
  text {
    display: block;
  }
}

// 分数线卡片
.major-header-card {
  margin-bottom: 32rpx;
  .major-title { font-size: 36rpx; font-weight: 600; color: #1D1D1F; margin-bottom: 8rpx; }
  .major-sub { font-size: 26rpx; color: #86868B; margin-bottom: 24rpx; }
}

.subject-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
  .subject-tag { font-size: 22rpx; color: #86868B; background: #fff; border: 1rpx solid #E5E5EA; padding: 6rpx 20rpx; border-radius: 30rpx; }
}

.data-grid-container {
  margin-bottom: 32rpx;
}

.grid-card {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20rpx;
}

.grid-item {
  background: #fff;
  border-radius: 20rpx;
  padding: 32rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  box-shadow: 0 4rpx 12rpx rgba(0,0,0,0.02);
  
  .g-val { font-size: 40rpx; font-weight: 700; color: #007AFF; margin-bottom: 8rpx; }
  .g-lbl { font-size: 22rpx; color: #86868B; }
}

.chart-card {
  .chart-wrapper {
    min-height: 400rpx;
  }
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.history-item {
  display: flex;
  align-items: center;
  gap: 32rpx;
  padding: 20rpx 0;
  border-bottom: 1rpx solid #F2F2F7;
  &:last-child { border: none; }
  
  .h-year { font-size: 28rpx; font-weight: 600; color: #86868B; width: 80rpx; }
  .h-main { flex: 1; display: flex; flex-direction: column; }
  .h-total { font-size: 30rpx; font-weight: 600; color: #1D1D1F; }
  .h-subs { font-size: 22rpx; color: #86868B; margin-top: 4rpx; }
}

// 预测
.predict-input-row {
  display: flex;
  gap: 20rpx;
  margin-bottom: 40rpx;
  .p-input { flex: 1; height: 88rpx; background: #F2F2F7; border-radius: 44rpx; padding: 0 40rpx; font-size: 28rpx; }
  .p-btn { width: 200rpx; height: 88rpx; background: #000; color: #fff; border-radius: 44rpx; display: flex; align-items: center; justify-content: center; font-size: 28rpx; font-weight: 600; }
}

.predict-outcome {
  display: flex;
  flex-direction: column;
  align-items: center;
  .prob-circle { display: flex; flex-direction: column; align-items: center; margin-bottom: 32rpx; .p-num { font-size: 72rpx; font-weight: 700; color: #007AFF; } .p-txt { font-size: 24rpx; color: #86868B; } }
  .suggestion-box { padding: 12rpx 40rpx; border-radius: 40rpx; font-size: 28rpx; font-weight: 600; background: #E8F4FD; color: #007AFF; }
}

.loading-box, .empty-box {
  padding: 100rpx 0;
  text-align: center;
  color: #86868B;
  font-size: 28rpx;
}
</style>
