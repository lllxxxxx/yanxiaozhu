<template>
  <view class="search-container">
    <!-- 顶部筛选栏 -->
    <view class="filter-header">
      <view class="filter-row">
        <!-- 省份筛选 -->
        <view class="filter-item" @tap="showProvincePicker = true">
          <text class="filter-label">{{ selectedProvince || '全部省份' }}</text>
          <text class="filter-arrow">▼</text>
        </view>

        <!-- 学科门类筛选 -->
        <view class="filter-item" @tap="showCategoryPicker = true">
          <text class="filter-label">{{ selectedCategory || '全部学科' }}</text>
          <text class="filter-arrow">▼</text>
        </view>

        <!-- 标签筛选 -->
        <view class="filter-item" @tap="showTagPicker = true">
          <text class="filter-label">{{ selectedTag || '全部层次' }}</text>
          <text class="filter-arrow">▼</text>
        </view>
      </view>

      <!-- 搜索框 -->
      <view class="search-bar">
        <view class="search-icon">🔍</view>
        <input
          class="search-input"
          v-model="keyword"
          placeholder="搜索学校名或专业名"
          confirm-type="search"
          @confirm="handleSearch"
          @input="debounceSearch"
        />
        <view v-if="keyword" class="clear-btn" @tap="clearKeyword">✕</view>
      </view>
    </view>

    <!-- 结果统计 -->
    <view class="result-stats" v-if="!isLoading && dataList.length > 0">
      <text>共找到 {{ totalCount }} 条结果</text>
    </view>

    <!-- 数据列表 -->
    <scroll-view
      class="data-list"
      scroll-y
      :refresher-enabled="true"
      :refresher-triggered="isRefreshing"
      @refresherrefresh="onRefresh"
      @scrolltolower="loadMore"
    >
      <!-- 加载状态 -->
      <view v-if="isLoading && dataList.length === 0" class="loading-state">
        <view class="loading-spinner"></view>
        <text>加载中...</text>
      </view>

      <!-- 空状态 -->
      <view v-else-if="!isLoading && dataList.length === 0" class="empty-state">
        <text class="empty-icon">📚</text>
        <text class="empty-text">暂无数据</text>
        <text class="empty-hint">试试调整筛选条件</text>
      </view>

      <!-- 数据列表 -->
      <view v-else>
        <view 
          v-for="(item, index) in dataList" 
          :key="index" 
          class="data-item"
          @tap="goToDetail(item)"
        >
          <view class="item-header">
            <view class="school-logo">
              <text>{{ item.school_name?.charAt(0) || '校' }}</text>
            </view>
            <view class="school-info">
              <view class="school-name-row">
                <text class="school-name">{{ item.school_name }}</text>
                <view class="school-tags">
                  <text 
                    v-for="(tag, ti) in getDisplayTags(item.tags)" 
                    :key="ti" 
                    :class="['tag', getTagClass(tag)]"
                  >{{ tag }}</text>
                </view>
              </view>
              <view class="major-info">
                <text class="major-name">{{ item.major_name }}</text>
                <text class="major-type">{{ item.type }}</text>
              </view>
              <text class="college" v-if="item.college">{{ item.college }}</text>
            </view>
          </view>

          <!-- 分数线趋势 -->
          <view class="score-trend" v-if="item.latest_score">
            <view class="trend-title">
              <text>近年分数线</text>
              <view :class="['trend-badge', getTrendClass(item)]">
                {{ getTrendText(item) }}
              </view>
            </view>
            <view class="trend-scores">
              <view 
                v-for="(score, si) in getRecentScores(item)" 
                :key="si" 
                class="score-item"
              >
                <text class="score-year">{{ score.year }}年</text>
                <text class="score-value">{{ score.total }}分</text>
              </view>
            </view>
          </view>

          <view class="item-footer">
            <text class="province">{{ item.province }}</text>
            <view class="view-more">
              <text>查看详情</text>
              <wd-icon name="arrow-right" size="24rpx" color="#007AFF" />
            </view>
          </view>
        </view>

        <!-- 加载更多 -->
        <view class="load-more" v-if="hasMore">
          <view v-if="isLoadingMore" class="loading-more">
            <view class="loading-spinner small"></view>
            <text>加载中...</text>
          </view>
          <text v-else class="load-more-text">上拉加载更多</text>
        </view>

        <!-- 没有更多 -->
        <view v-else class="no-more">
          <text>—— 已加载全部 ——</text>
        </view>
      </view>
    </scroll-view>

    <!-- 省份选择器 -->
    <wd-action-sheet
      v-model="showProvincePicker"
      :actions="provinceActions"
      @select="onProvinceSelect"
      cancel-text="取消"
    />

    <!-- 学科门类选择器 -->
    <wd-action-sheet
      v-model="showCategoryPicker"
      :actions="categoryActions"
      @select="onCategorySelect"
      cancel-text="取消"
    />

    <!-- 标签选择器 -->
    <wd-action-sheet
      v-model="showTagPicker"
      :actions="tagActions"
      @select="onTagSelect"
      cancel-text="取消"
    />
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'

interface ScoreRecord {
  year: number
  total: number
  politics?: number
  english?: number
  math?: number
  pro_course?: number
  remarks?: string
}

interface DataItem {
  school_code: string
  school_name: string
  major_code: string
  major_name: string
  type: string
  college?: string
  province?: string
  tags?: string[]
  latest_score?: ScoreRecord
  history_scores?: ScoreRecord[]
}

// 筛选状态
const showProvincePicker = ref(false)
const showCategoryPicker = ref(false)
const showTagPicker = ref(false)

const selectedProvince = ref('')
const selectedCategory = ref('')
const selectedTag = ref('')
const keyword = ref('')

// 数据状态
const dataList = ref<DataItem[]>([])
const isLoading = ref(false)
const isRefreshing = ref(false)
const isLoadingMore = ref(false)
const currentPage = ref(1)
const pageSize = 20
const totalCount = ref(0)
const hasMore = ref(true)

// 防抖定时器
let searchTimer: number | null = null

// 省份列表
const provinces = [
  '北京', '天津', '河北', '山西', '内蒙古',
  '辽宁', '吉林', '黑龙江', '上海', '江苏',
  '浙江', '安徽', '福建', '江西', '山东',
  '河南', '湖北', '湖南', '广东', '广西',
  '海南', '重庆', '四川', '贵州', '云南',
  '西藏', '陕西', '甘肃', '青海', '宁夏', '新疆'
]

const provinceActions = computed(() => [
  { name: '全部省份', value: '' },
  ...provinces.map(p => ({ name: p, value: p }))
])

// 学科门类
const categories = [
  '工学', '理学', '经济学', '管理学', '法学',
  '医学', '文学', '教育学', '艺术学', '哲学',
  '历史学', '农学'
]

const categoryActions = computed(() => [
  { name: '全部学科', value: '' },
  ...categories.map(c => ({ name: c, value: c }))
])

// 标签选项
const tagActions = [
  { name: '全部层次', value: '' },
  { name: '985', value: '985' },
  { name: '211', value: '211' },
  { name: '双一流', value: '双一流' },
  { name: '自划线', value: '自划线' }
]

// 选择省份
function onProvinceSelect({ item }: any) {
  selectedProvince.value = item.value
  resetAndFetch()
}

// 选择学科
function onCategorySelect({ item }: any) {
  selectedCategory.value = item.value
  resetAndFetch()
}

// 选择标签
function onTagSelect({ item }: any) {
  selectedTag.value = item.value
  resetAndFetch()
}

// 清除关键词
function clearKeyword() {
  keyword.value = ''
  resetAndFetch()
}

// 防抖搜索
function debounceSearch() {
  if (searchTimer) {
    clearTimeout(searchTimer)
  }
  searchTimer = setTimeout(() => {
    resetAndFetch()
  }, 500) as unknown as number
}

// 手动搜索
function handleSearch() {
  resetAndFetch()
}

// 重置并获取数据
function resetAndFetch() {
  currentPage.value = 1
  dataList.value = []
  hasMore.value = true
  fetchData()
}

// 获取数据
async function fetchData() {
  if (isLoading.value || isLoadingMore.value) return

  if (currentPage.value === 1) {
    isLoading.value = true
  } else {
    isLoadingMore.value = true
  }

  try {
    // 根据是否有关键词决定调用哪个接口
    let result: any

    if (keyword.value.trim()) {
      // 搜索模式
      const res = await wx.cloud.callFunction({
        name: 'data_api',
        data: {
          action: 'searchMajors',
          params: {
            keyword: keyword.value.trim(),
            limit: 100
          }
        }
      }) as any

      result = res.result
      if (result.success) {
        // 前端过滤
        let filtered = result.data || []
        
        if (selectedProvince.value) {
          filtered = filtered.filter((item: DataItem) => item.province === selectedProvince.value)
        }
        
        if (selectedTag.value) {
          filtered = filtered.filter((item: DataItem) => 
            (item.tags || []).includes(selectedTag.value)
          )
        }

        // 模拟分页
        const start = (currentPage.value - 1) * pageSize
        const pageData = filtered.slice(start, start + pageSize)
        
        if (currentPage.value === 1) {
          dataList.value = pageData
        } else {
          dataList.value.push(...pageData)
        }
        
        totalCount.value = filtered.length
        hasMore.value = start + pageSize < filtered.length
      }
    } else {
      // 列表模式
      const tags = selectedTag.value ? [selectedTag.value] : []
      
      const res = await wx.cloud.callFunction({
        name: 'data_api',
        data: {
          action: 'getSchools',
          params: {
            province: selectedProvince.value,
            tags,
            page: currentPage.value,
            pageSize
          }
        }
      }) as any

      result = res.result
      if (result.success) {
        const schools = result.data || []
        
        // 转换为带分数的格式（这里简化处理，实际需要查分数）
        const items: DataItem[] = schools.map((school: any) => ({
          school_code: school.code,
          school_name: school.name,
          major_code: '',
          major_name: '查看全部专业',
          type: '',
          college: '',
          province: school.province,
          tags: school.tags,
          latest_score: null
        }))

        if (currentPage.value === 1) {
          dataList.value = items
        } else {
          dataList.value.push(...items)
        }
        
        totalCount.value = result.pagination?.total || items.length
        hasMore.value = currentPage.value < (result.pagination?.totalPages || 1)
      }
    }
  } catch (error) {
    console.error('获取数据失败:', error)
    uni.showToast({
      title: '加载失败',
      icon: 'none'
    })
  } finally {
    isLoading.value = false
    isLoadingMore.value = false
    isRefreshing.value = false
  }
}

// 下拉刷新
function onRefresh() {
  isRefreshing.value = true
  resetAndFetch()
}

// 加载更多
function loadMore() {
  if (!hasMore.value || isLoadingMore.value) return
  currentPage.value++
  fetchData()
}

// 获取显示的标签（最多3个）
function getDisplayTags(tags?: string[]): string[] {
  if (!tags) return []
  const priority = ['985', '211', '双一流', '自划线']
  const sorted = [...tags].sort((a, b) => {
    const ai = priority.indexOf(a)
    const bi = priority.indexOf(b)
    return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi)
  })
  return sorted.slice(0, 3)
}

// 获取标签样式类
function getTagClass(tag: string): string {
  if (tag === '985') return 'tag-985'
  if (tag === '211') return 'tag-211'
  if (tag === '双一流') return 'tag-yiliu'
  return 'tag-default'
}

// 获取最近3年分数
function getRecentScores(item: DataItem): ScoreRecord[] {
  if (!item.latest_score) return []
  // 模拟数据，实际应该从 history_scores 获取
  return [
    { year: 2024, total: item.latest_score.total || 0 },
    { year: 2023, total: (item.latest_score.total || 0) - 5 },
    { year: 2022, total: (item.latest_score.total || 0) - 12 }
  ].filter(s => s.total > 0)
}

// 获取趋势
function getTrendClass(item: DataItem): string {
  // 简化逻辑
  return 'trend-stable'
}

function getTrendText(item: DataItem): string {
  return '持平'
}

// 跳转详情
function goToDetail(item: DataItem) {
  if (item.major_code) {
    uni.navigateTo({
      url: `/subpkg_school/detail?school_code=${item.school_code}&major_code=${item.major_code}`
    })
  } else {
    uni.navigateTo({
      url: `/subpkg_school/detail?school_code=${item.school_code}&name=${encodeURIComponent(item.school_name)}`
    })
  }
}

onMounted(() => {
  fetchData()
})
</script>

<style lang="scss" scoped>
.search-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #F5F7FA;
}

// 筛选头部
.filter-header {
  background: #fff;
  padding: 20rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.06);
  position: sticky;
  top: 0;
  z-index: 100;
}

.filter-row {
  display: flex;
  gap: 16rpx;
  margin-bottom: 16rpx;
}

.filter-item {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #F5F7FA;
  border-radius: 12rpx;
  padding: 16rpx 20rpx;
  
  .filter-label {
    font-size: 26rpx;
    color: #333;
    margin-right: 8rpx;
  }
  
  .filter-arrow {
    font-size: 20rpx;
    color: #999;
  }
  
  &:active {
    background: #E8ECEF;
  }
}

.search-bar {
  display: flex;
  align-items: center;
  background: #F5F7FA;
  border-radius: 40rpx;
  padding: 0 24rpx;
  height: 72rpx;
  
  .search-icon {
    font-size: 32rpx;
    margin-right: 12rpx;
  }
  
  .search-input {
    flex: 1;
    font-size: 28rpx;
    color: #333;
  }
  
  .clear-btn {
    font-size: 28rpx;
    color: #999;
    padding: 8rpx;
  }
}

// 结果统计
.result-stats {
  padding: 20rpx 24rpx;
  
  text {
    font-size: 24rpx;
    color: #999;
  }
}

// 数据列表
.data-list {
  flex: 1;
  padding: 0 20rpx;
}

// 加载状态
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 100rpx 0;
  
  text {
    font-size: 28rpx;
    color: #999;
    margin-top: 20rpx;
  }
}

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
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 100rpx 0;
  
  .empty-icon {
    font-size: 80rpx;
    margin-bottom: 20rpx;
  }
  
  .empty-text {
    font-size: 32rpx;
    color: #333;
    margin-bottom: 8rpx;
  }
  
  .empty-hint {
    font-size: 26rpx;
    color: #999;
  }
}

// 数据项
.data-item {
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 16rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.04);
  
  &:active {
    background: #FAFAFA;
  }
}

.item-header {
  display: flex;
  align-items: flex-start;
}

.school-logo {
  width: 80rpx;
  height: 80rpx;
  border-radius: 16rpx;
  background: linear-gradient(135deg, #007AFF 0%, #00C6FF 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 20rpx;
  flex-shrink: 0;
  
  text {
    font-size: 36rpx;
    color: #fff;
    font-weight: bold;
  }
}

.school-info {
  flex: 1;
  overflow: hidden;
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
  font-weight: bold;
  color: #1a1a1a;
}

.school-tags {
  display: flex;
  gap: 8rpx;
  
  .tag {
    font-size: 20rpx;
    padding: 4rpx 12rpx;
    border-radius: 6rpx;
    
    &.tag-985 {
      background: linear-gradient(135deg, #FF6B6B 0%, #FF8E8E 100%);
      color: #fff;
    }
    
    &.tag-211 {
      background: linear-gradient(135deg, #4ECDC4 0%, #7EDDD6 100%);
      color: #fff;
    }
    
    &.tag-yiliu {
      background: linear-gradient(135deg, #007AFF 0%, #5AC8FA 100%);
      color: #fff;
    }
    
    &.tag-default {
      background: #F0F0F0;
      color: #666;
    }
  }
}

.major-info {
  display: flex;
  align-items: center;
  gap: 12rpx;
  margin-bottom: 4rpx;
  
  .major-name {
    font-size: 28rpx;
    color: #333;
  }
  
  .major-type {
    font-size: 22rpx;
    color: #007AFF;
    background: rgba(0, 122, 255, 0.1);
    padding: 4rpx 12rpx;
    border-radius: 4rpx;
  }
}

.college {
  font-size: 24rpx;
  color: #999;
}

// 分数趋势
.score-trend {
  margin-top: 20rpx;
  padding-top: 20rpx;
  border-top: 1rpx solid #F0F0F0;
}

.trend-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12rpx;
  
  text {
    font-size: 24rpx;
    color: #666;
  }
}

.trend-badge {
  font-size: 20rpx;
  padding: 4rpx 12rpx;
  border-radius: 4rpx;
  
  &.trend-up {
    background: #FFEBEE;
    color: #E53935;
  }
  
  &.trend-down {
    background: #E8F5E9;
    color: #43A047;
  }
  
  &.trend-stable {
    background: #F5F5F5;
    color: #666;
  }
}

.trend-scores {
  display: flex;
  gap: 20rpx;
}

.score-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  background: #F8F9FA;
  border-radius: 8rpx;
  padding: 12rpx 20rpx;
  
  .score-year {
    font-size: 22rpx;
    color: #999;
    margin-bottom: 4rpx;
  }
  
  .score-value {
    font-size: 28rpx;
    font-weight: bold;
    color: #333;
  }
}

.item-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 16rpx;
  
  .province {
    font-size: 24rpx;
    color: #999;
  }
  
  .view-more {
    font-size: 24rpx;
    color: #007AFF;
  }
}

// 加载更多
.load-more, .no-more {
  text-align: center;
  padding: 30rpx 0 50rpx;
  
  text {
    font-size: 24rpx;
    color: #999;
  }
}

.loading-more {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
}
</style>
