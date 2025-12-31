<template>
  <view class="compare-container">
    <!-- 头部提示 -->
    <view class="compare-header" v-if="compareList.length < 2">
      <text class="header-tip">已选择 {{ compareList.length }}/2 所院校</text>
      <text class="header-hint">在院校详情页点击"加入对比"添加</text>
    </view>

    <!-- 对比内容 -->
    <scroll-view class="compare-content" scroll-y v-if="compareList.length === 2">
      <!-- 院校信息对比 -->
      <view class="compare-section">
        <view class="section-title">院校信息</view>
        <view class="compare-row">
          <view class="compare-item left">
            <view class="school-header-compare">
              <view class="school-logo-compare">
                <text>{{ compareList[0].name?.charAt(0) || '校' }}</text>
              </view>
              <text class="school-name-compare">{{ compareList[0].name }}</text>
            </view>
            <view class="school-tags-compare">
              <text 
                v-for="(tag, index) in (compareList[0].tags || [])" 
                :key="index"
                :class="['tag-compare', getTagClass(tag)]"
              >{{ tag }}</text>
            </view>
            <text class="school-location-compare">{{ compareList[0].province }} · {{ compareList[0].city }}</text>
          </view>

          <view class="compare-divider">
            <text class="vs-text">VS</text>
          </view>

          <view class="compare-item right">
            <view class="school-header-compare">
              <view class="school-logo-compare">
                <text>{{ compareList[1].name?.charAt(0) || '校' }}</text>
              </view>
              <text class="school-name-compare">{{ compareList[1].name }}</text>
            </view>
            <view class="school-tags-compare">
              <text 
                v-for="(tag, index) in (compareList[1].tags || [])" 
                :key="index"
                :class="['tag-compare', getTagClass(tag)]"
              >{{ tag }}</text>
            </view>
            <text class="school-location-compare">{{ compareList[1].province }} · {{ compareList[1].city }}</text>
          </view>
        </view>
      </view>

      <!-- 分数线对比 -->
      <view class="compare-section" v-if="scoreDataList.length === 2">
        <view class="section-title">考研难度对比</view>
        <view class="section-subtitle">近3年分数线趋势</view>
        
        <!-- 折线图 -->
        <view class="chart-container">
          <ScoreLineChart
            v-if="chartData && chartData.categories.length > 0"
            :chartData="chartData"
            :showLegend="true"
            :colors="['#007AFF', '#34C759']"
          />
        </view>

        <!-- 最新分数线 -->
        <view class="score-compare-row">
          <view class="score-item-compare">
            <text class="score-label">最新分数线</text>
            <text class="score-value" :class="{ highlight: getLatestScore(0) > getLatestScore(1) }">
              {{ getLatestScore(0) || '-' }}分
            </text>
          </view>
          <view class="score-item-compare">
            <text class="score-label">最新分数线</text>
            <text class="score-value" :class="{ highlight: getLatestScore(1) > getLatestScore(0) }">
              {{ getLatestScore(1) || '-' }}分
            </text>
          </view>
        </view>
      </view>

      <!-- 考试科目对比 -->
      <view class="compare-section" v-if="scoreDataList.length === 2 && hasExamSubjects()">
        <view class="section-title">考试科目</view>
        <view class="subjects-compare-row">
          <view class="subjects-item-compare">
            <view 
              v-for="(subject, index) in (scoreDataList[0]?.exam_subjects || [])" 
              :key="index"
              class="subject-badge"
            >
              {{ subject }}
            </view>
          </view>
          <view class="subjects-item-compare">
            <view 
              v-for="(subject, index) in (scoreDataList[1]?.exam_subjects || [])" 
              :key="index"
              class="subject-badge"
            >
              {{ subject }}
            </view>
          </view>
        </view>
      </view>

      <!-- AI 对比分析 -->
      <view class="compare-section">
        <view class="ai-section">
          <view class="ai-header">
            <view class="ai-title-row">
              <text class="section-title">AI 对比分析</text>
              <text class="ai-badge">AI</text>
            </view>
            <view 
              class="ai-btn" 
              @tap="loadAIAnalysis"
              :class="{ loading: isLoadingAI }"
            >
              <wd-icon name="chat" size="24rpx" color="#007AFF" />
              <text>{{ aiAnalysis ? '重新分析' : '开始分析' }}</text>
            </view>
          </view>

          <view v-if="isLoadingAI" class="ai-loading">
            <view class="loading-spinner small"></view>
            <text>AI 正在分析中...</text>
          </view>

          <view v-if="aiAnalysis && !isLoadingAI" class="ai-content">
            <text class="ai-text">{{ aiAnalysis }}</text>
          </view>

          <view v-if="!aiAnalysis && !isLoadingAI" class="ai-placeholder">
            <text>点击上方按钮，让 AI 为您分析两所院校的优劣势</text>
          </view>
        </view>
      </view>
    </scroll-view>

    <!-- 空状态 -->
    <view v-else class="empty-compare">
      <wd-icon name="info-circle" size="120rpx" color="#C7C7CC" />
      <text class="empty-text">请先添加2所院校进行对比</text>
      <text class="empty-hint">在院校详情页点击"加入对比"按钮</text>
      <view class="empty-action" @tap="goToSearch">
        <text>去搜索院校</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { onShow } from '@dcloudio/uni-app'

interface CompareSchool {
  code: string
  name: string
  province?: string
  city?: string
  tags?: string[]
  major_code?: string
  major_name?: string
}

interface ScoreData {
  school_code: string
  school_name: string
  major_code: string
  major_name: string
  type: string
  exam_subjects?: string[]
  history_scores?: Array<{
    year: number
    total: number
  }>
}

interface ChartData {
  categories: string[]
  series: Array<{
    name: string
    data: number[]
  }>
}

// 状态
const compareList = ref<CompareSchool[]>([])
const scoreDataList = ref<ScoreData[]>([])
const chartData = ref<ChartData | null>(null)
const aiAnalysis = ref('')
const isLoadingAI = ref(false)

// 页面显示时加载对比列表
onShow(() => {
  loadCompareList()
})

// 加载对比列表
function loadCompareList() {
  try {
    const saved = uni.getStorageSync('compare_schools')
    if (saved && Array.isArray(saved)) {
      compareList.value = saved.slice(0, 2) // 最多2个
      if (compareList.value.length === 2) {
        loadScoreData()
      }
    }
  } catch (error) {
    console.error('加载对比列表失败:', error)
  }
}

// 加载分数线数据
async function loadScoreData() {
  if (compareList.value.length !== 2) return

  scoreDataList.value = []
  
  for (const school of compareList.value) {
    if (!school.code || !school.major_code) continue
    
    try {
      const res = await wx.cloud.callFunction({
        name: 'data_api',
        data: {
          action: 'getScoreTrend',
          params: {
            school_code: school.code,
            major_code: school.major_code
          }
        }
      }) as any

      if (res.result.success) {
        scoreDataList.value.push(res.result.data)
      }
    } catch (error) {
      console.error(`加载${school.name}分数线失败:`, error)
    }
  }

  // 生成图表数据
  if (scoreDataList.value.length === 2) {
    generateChartData()
  }
}

// 生成图表数据
function generateChartData() {
  if (scoreDataList.value.length !== 2) return

  const [data1, data2] = scoreDataList.value
  
  // 获取近3年数据
  const years: number[] = []
  const scores1: number[] = []
  const scores2: number[] = []

  // 从两个学校的数据中提取年份
  const allYears = new Set<number>()
  data1.history_scores?.forEach(s => allYears.add(s.year))
  data2.history_scores?.forEach(s => allYears.add(s.year))
  
  const sortedYears = Array.from(allYears).sort((a, b) => b - a).slice(0, 3).reverse()

  sortedYears.forEach(year => {
    const score1 = data1.history_scores?.find(s => s.year === year)?.total || 0
    const score2 = data2.history_scores?.find(s => s.year === year)?.total || 0
    
    if (score1 > 0 || score2 > 0) {
      years.push(year)
      scores1.push(score1)
      scores2.push(score2)
    }
  })

  chartData.value = {
    categories: years.map(y => `${y}年`),
    series: [
      {
        name: data1.school_name,
        data: scores1
      },
      {
        name: data2.school_name,
        data: scores2
      }
    ]
  }
}

// 获取最新分数线
function getLatestScore(index: number): number {
  const data = scoreDataList.value[index]
  if (!data?.history_scores || data.history_scores.length === 0) return 0
  const sorted = [...data.history_scores].sort((a, b) => b.year - a.year)
  return sorted[0]?.total || 0
}

// 检查是否有考试科目
function hasExamSubjects(): boolean {
  return scoreDataList.value.some(data => data.exam_subjects && data.exam_subjects.length > 0)
}

// 标签样式类
function getTagClass(tag: string): string {
  if (tag === '985') return 'tag-985'
  if (tag === '211') return 'tag-211'
  if (tag === '双一流') return 'tag-yiliu'
  if (tag === '自划线') return 'tag-zihua'
  return 'tag-default'
}

// 加载 AI 分析
async function loadAIAnalysis() {
  if (compareList.value.length !== 2) return

  isLoadingAI.value = true
  aiAnalysis.value = ''

  try {
    const school1 = compareList.value[0]
    const school2 = compareList.value[1]
    
    const prompt = `请对比分析${school1.name}和${school2.name}这两所院校对于考研学生来说，各有什么优劣势？请从以下维度分析：
1. 学校综合实力和声誉
2. 考研难度（分数线、竞争激烈程度）
3. 地理位置和就业前景
4. 专业特色和优势学科
5. 学费和奖助学金情况

请给出客观、专业的分析，每所学校各列出3-5个优劣势点。`

    const res = await wx.cloud.callFunction({
      name: 'ai_search',
      data: { prompt }
    }) as any

    if (res.result.success) {
      aiAnalysis.value = res.result.reply || ''
    } else {
      uni.showToast({
        title: res.result.error || '分析失败',
        icon: 'none'
      })
    }
  } catch (error) {
    console.error('AI分析失败:', error)
    uni.showToast({
      title: '网络请求失败',
      icon: 'none'
    })
  } finally {
    isLoadingAI.value = false
  }
}

// 跳转到搜索页
function goToSearch() {
  uni.switchTab({
    url: '/pages/data/search'
  })
}
</script>

<style lang="scss" scoped>
.compare-container {
  min-height: 100vh;
  background: #F5F5F7;
  display: flex;
  flex-direction: column;
}

// 头部提示
.compare-header {
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(20rpx);
  -webkit-backdrop-filter: blur(20rpx);
  padding: 24rpx;
  border-bottom: 1rpx solid rgba(0, 0, 0, 0.05);
  
  .header-tip {
    font-size: 28rpx;
    font-weight: 600;
    color: #1D1D1F;
    display: block;
    margin-bottom: 8rpx;
  }
  
  .header-hint {
    font-size: 24rpx;
    color: #86868B;
  }
}

// 对比内容
.compare-content {
  flex: 1;
  padding: 24rpx;
}

.compare-section {
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(20rpx);
  -webkit-backdrop-filter: blur(20rpx);
  border-radius: 24rpx;
  padding: 28rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);
  border: 1rpx solid rgba(0, 0, 0, 0.05);
}

.section-title {
  font-size: 32rpx;
  font-weight: 600;
  color: #1D1D1F;
  margin-bottom: 20rpx;
}

.section-subtitle {
  font-size: 24rpx;
  color: #86868B;
  margin-bottom: 24rpx;
}

// 对比行
.compare-row {
  display: flex;
  align-items: flex-start;
  gap: 16rpx;
}

.compare-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.school-header-compare {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 16rpx;
}

.school-logo-compare {
  width: 96rpx;
  height: 96rpx;
  border-radius: 20rpx;
  background: linear-gradient(135deg, #007AFF 0%, #5AC8FA 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 12rpx;
  box-shadow: 0 4rpx 12rpx rgba(0, 122, 255, 0.25);
  
  text {
    font-size: 40rpx;
    color: #fff;
    font-weight: 600;
  }
}

.school-name-compare {
  font-size: 28rpx;
  font-weight: 600;
  color: #1D1D1F;
  text-align: center;
  margin-bottom: 12rpx;
}

.school-tags-compare {
  display: flex;
  flex-wrap: wrap;
  gap: 8rpx;
  justify-content: center;
  margin-bottom: 12rpx;
}

.tag-compare {
  font-size: 20rpx;
  padding: 4rpx 12rpx;
  border-radius: 12rpx;
  font-weight: 500;
  
  &.tag-985 {
    background: linear-gradient(135deg, #FF3B30 0%, #FF6B6B 100%);
    color: #fff;
  }
  
  &.tag-211 {
    background: linear-gradient(135deg, #34C759 0%, #4ECDC4 100%);
    color: #fff;
  }
  
  &.tag-yiliu {
    background: linear-gradient(135deg, #007AFF 0%, #5AC8FA 100%);
    color: #fff;
  }
  
  &.tag-zihua {
    background: linear-gradient(135deg, #AF52DE 0%, #BF5AF2 100%);
    color: #fff;
  }
  
  &.tag-default {
    background: rgba(242, 242, 247, 0.8);
    color: #86868B;
  }
}

.school-location-compare {
  font-size: 22rpx;
  color: #86868B;
  text-align: center;
}

.compare-divider {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 80rpx;
  flex-shrink: 0;
  
  .vs-text {
    font-size: 32rpx;
    font-weight: 600;
    color: #007AFF;
    background: rgba(0, 122, 255, 0.1);
    padding: 12rpx 20rpx;
    border-radius: 20rpx;
  }
}

// 图表容器
.chart-container {
  margin: 24rpx 0;
}

// 分数线对比行
.score-compare-row {
  display: flex;
  gap: 16rpx;
  margin-top: 24rpx;
}

.score-item-compare {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  background: rgba(242, 242, 247, 0.5);
  border-radius: 16rpx;
  padding: 20rpx;
  
  .score-label {
    font-size: 22rpx;
    color: #86868B;
    margin-bottom: 8rpx;
  }
  
  .score-value {
    font-size: 36rpx;
    font-weight: 600;
    color: #1D1D1F;
    
    &.highlight {
      color: #007AFF;
    }
  }
}

// 考试科目对比
.subjects-compare-row {
  display: flex;
  gap: 16rpx;
}

.subjects-item-compare {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.subject-badge {
  background: rgba(0, 122, 255, 0.1);
  color: #007AFF;
  font-size: 24rpx;
  padding: 12rpx 16rpx;
  border-radius: 12rpx;
  text-align: center;
  font-weight: 500;
}

// AI 分析区域
.ai-section {
  .ai-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20rpx;
  }
  
  .ai-title-row {
    display: flex;
    align-items: center;
    gap: 8rpx;
  }
  
  .ai-badge {
    background: linear-gradient(135deg, #007AFF 0%, #5AC8FA 100%);
    color: #fff;
    font-size: 20rpx;
    padding: 4rpx 12rpx;
    border-radius: 8rpx;
    font-weight: 500;
  }
  
  .ai-btn {
    display: flex;
    align-items: center;
    gap: 8rpx;
    background: rgba(0, 122, 255, 0.1);
    border-radius: 20rpx;
    padding: 12rpx 20rpx;
    
    text {
      font-size: 24rpx;
      color: #007AFF;
      font-weight: 500;
    }
    
    &.loading {
      opacity: 0.6;
    }
    
    &:active {
      background: rgba(0, 122, 255, 0.2);
    }
  }
  
  .ai-loading {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 16rpx;
    padding: 40rpx 0;
    
    text {
      font-size: 26rpx;
      color: #86868B;
    }
  }
  
  .ai-content {
    background: rgba(242, 242, 247, 0.5);
    border-radius: 16rpx;
    padding: 24rpx;
    margin-top: 20rpx;
    
    .ai-text {
      font-size: 28rpx;
      line-height: 1.8;
      color: #1D1D1F;
      white-space: pre-wrap;
    }
  }
  
  .ai-placeholder {
    text-align: center;
    padding: 40rpx 0;
    
    text {
      font-size: 26rpx;
      color: #86868B;
    }
  }
}

// 加载动画
.loading-spinner {
  width: 48rpx;
  height: 48rpx;
  border: 4rpx solid #E5E5E5;
  border-top-color: #007AFF;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  
  &.small {
    width: 32rpx;
    height: 32rpx;
    border-width: 3rpx;
  }
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

// 空状态
.empty-compare {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80rpx 40rpx;
  
  .empty-text {
    font-size: 32rpx;
    font-weight: 600;
    color: #1D1D1F;
    margin: 32rpx 0 12rpx;
  }
  
  .empty-hint {
    font-size: 26rpx;
    color: #86868B;
    margin-bottom: 48rpx;
    text-align: center;
  }
  
  .empty-action {
    background: #007AFF;
    color: #fff;
    font-size: 28rpx;
    font-weight: 500;
    padding: 20rpx 48rpx;
    border-radius: 24rpx;
    box-shadow: 0 4rpx 12rpx rgba(0, 122, 255, 0.3);
    
    &:active {
      opacity: 0.8;
      transform: scale(0.98);
    }
  }
}
</style>

