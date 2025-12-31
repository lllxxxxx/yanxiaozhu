<template>
  <view class="search-container">
    <!-- 顶部筛选栏 -->
    <view class="filter-header">
      <view class="filter-row">
        <!-- 省份筛选 -->
        <view class="filter-pill" @tap="showProvincePicker = true">
          <text>{{ selectedProvince || '省份' }}</text>
          <wd-icon name="caret-down-small" size="20rpx" color="#86868B" />
        </view>

        <!-- 学科门类筛选 -->
        <view class="filter-pill" @tap="showCategoryPicker = true">
          <text>{{ selectedCategory || '学科' }}</text>
          <wd-icon name="caret-down-small" size="20rpx" color="#86868B" />
        </view>

        <!-- 标签筛选 -->
        <view class="filter-pill" @tap="showTagPicker = true">
          <text>{{ selectedTag || '层次' }}</text>
          <wd-icon name="caret-down-small" size="20rpx" color="#86868B" />
        </view>
      </view>

      <!-- 搜索框 -->
      <view class="search-box">
        <wd-icon name="search" size="32rpx" color="#86868B" />
        <input
          class="search-input"
          v-model="keyword"
          placeholder="搜索学校或专业"
          confirm-type="search"
          @confirm="handleSearch"
          @input="debounceSearch"
        />
        <view v-if="keyword" class="clear-icon" @tap="clearKeyword">
          <wd-icon name="error-fill" size="28rpx" color="#C7C7CC" />
        </view>
      </view>
    </view>

    <!-- 数据列表 -->
    <scroll-view
      class="list-scroll"
      scroll-y
      :refresher-enabled="true"
      :refresher-triggered="isRefreshing"
      :lower-threshold="100"
      @refresherrefresh="onRefresh"
      @scrolltolower="loadMore"
    >
      <view class="list-content">
        <!-- 结果统计 -->
        <view class="stats-bar" v-if="!isLoading && dataList.length > 0">
          <text v-if="keyword">找到 {{ totalCount }} 个专业方向</text>
          <text v-else>共 {{ totalCount }} 个专业方向</text>
        </view>

        <!-- 加载中 -->
        <view v-if="isLoading && dataList.length === 0" class="state-view">
          <wd-loading size="40rpx" />
          <text>正在检索数据...</text>
        </view>

        <!-- 空状态 -->
        <view v-else-if="!isLoading && dataList.length === 0" class="state-view">
          <wd-icon name="search" size="80rpx" color="#D1D1D6" />
          <text>未找到相关信息</text>
          <text class="hint">尝试更换关键词或筛选条件</text>
        </view>

        <!-- 列表项 (Card UI) -->
        <view 
          v-else
          v-for="(item, index) in dataList" 
          :key="index" 
          class="school-card"
          @tap="goToDetail(item)"
        >
          <view class="card-inner">
            <!-- 左侧 Logo -->
            <view class="logo-box">
              <text>{{ item.school_name?.charAt(0) || '校' }}</text>
            </view>
            
            <!-- 中间 信息 -->
            <view class="info-content">
              <text class="school-name">{{ item.school_name }}</text>
              
              <view class="tags-row">
                <text 
                  v-for="(tag, ti) in getDisplayTags(item.tags)" 
                  :key="ti" 
                  :class="['tag-pill', getTagClass(tag)]"
                >{{ tag }}</text>
              </view>
              
              <view class="location-row">
                <wd-icon name="location" size="24rpx" color="#9CA3AF" />
                <text class="location-text">{{ item.province }} · {{ item.college || '全部学院' }}</text>
              </view>
            </view>

            <!-- 右侧 箭头 -->
            <view class="action-arrow">
              <wd-icon name="arrow-right" size="32rpx" color="#D1D1D6" />
            </view>
          </view>

          <!-- 分数预览 (如果有) -->
          <view class="score-preview" v-if="item.latest_score && item.latest_score.total">
            <view class="score-info">
              <text class="score-label">{{ item.latest_score.year || '最新' }}年复试线</text>
              <text class="score-value">{{ item.latest_score.total }}分</text>
            </view>
            <view class="major-hint" v-if="item.major_name && item.major_name !== '查看全部专业'">
              <text>{{ item.major_name }}</text>
            </view>
          </view>
        </view>

        <!-- 加载更多 -->
        <view class="footer-loader" v-if="hasMore">
          <wd-loading size="32rpx" v-if="isLoadingMore" />
          <text v-else>上拉加载更多</text>
        </view>
        <view v-else-if="dataList.length > 0" class="footer-loader">
          <text>已经到底了</text>
        </view>
      </view>
    </scroll-view>

    <!-- 筛选组件 -->
    <wd-action-sheet
      v-model="showProvincePicker"
      :actions="provinceActions"
      @select="onProvinceSelect"
      cancel-text="取消"
    ></wd-action-sheet>

    <wd-action-sheet
      v-model="showCategoryPicker"
      :actions="categoryActions"
      @select="onCategorySelect"
      cancel-text="取消"
    ></wd-action-sheet>

    <wd-action-sheet
      v-model="showTagPicker"
      :actions="tagActions"
      @select="onTagSelect"
      cancel-text="取消"
    ></wd-action-sheet>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'

interface ScoreRecord {
  year: number
  total: number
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
}

const showProvincePicker = ref(false)
const showCategoryPicker = ref(false)
const showTagPicker = ref(false)

const selectedProvince = ref('')
const selectedCategory = ref('')
const selectedTag = ref('')
const keyword = ref('')

const dataList = ref<DataItem[]>([])
const isLoading = ref(false)
const isRefreshing = ref(false)
const isLoadingMore = ref(false)
const currentPage = ref(1)
const pageSize = 20
const totalCount = ref(0)
const hasMore = ref(true)

let searchTimer: number | null = null
// 搜索关键词时的缓存数据
let searchCache: DataItem[] = []
let searchCacheKeyword = ''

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

const categories = [
  '工学', '理学', '经济学', '管理学', '法学',
  '医学', '文学', '教育学', '艺术学', '哲学',
  '历史学', '农学'
]

const categoryActions = computed(() => [
  { name: '全部学科', value: '' },
  ...categories.map(c => ({ name: c, value: c }))
])

const tagActions = [
  { name: '全部层次', value: '' },
  { name: '985', value: '985' },
  { name: '211', value: '211' },
  { name: '双一流', value: '双一流' },
  { name: '自划线', value: '自划线' }
]

function onProvinceSelect({ item }: any) {
  selectedProvince.value = item.value
  resetAndFetch()
}

function onCategorySelect({ item }: any) {
  selectedCategory.value = item.value
  resetAndFetch()
}

function onTagSelect({ item }: any) {
  selectedTag.value = item.value
  resetAndFetch()
}

function clearKeyword() {
  keyword.value = ''
  resetAndFetch()
}

function debounceSearch() {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    resetAndFetch()
  }, 500) as unknown as number
}

function handleSearch() {
  resetAndFetch()
}

function resetAndFetch() {
  currentPage.value = 1
  dataList.value = []
  hasMore.value = true
  searchCache = [] // 清空搜索缓存
  searchCacheKeyword = ''
  fetchData()
}

async function fetchData() {
  if (isLoading.value || isLoadingMore.value) return

  if (currentPage.value === 1) isLoading.value = true
  else isLoadingMore.value = true

  try {
    let result: any
    console.log(`正在获取数据 (页码: ${currentPage.value})...`)
    
    if (keyword.value.trim()) {
      // 搜索关键词模式：首次搜索时获取所有结果并缓存
      const currentKeyword = keyword.value.trim()
      
      // 如果关键词改变或首次搜索，重新获取
      if (currentKeyword !== searchCacheKeyword || currentPage.value === 1) {
        const res = await wx.cloud.callFunction({
          name: 'data_api',
          data: {
            action: 'searchMajors',
            params: { keyword: currentKeyword, limit: 1000 } // 增加limit以获取更多结果
          }
        }) as any
        result = res.result
        console.log('搜索结果:', result)
        
        if (result.success) {
          let filtered = result.data || []
          // 应用筛选条件
          if (selectedProvince.value) {
            filtered = filtered.filter((item: DataItem) => item.province === selectedProvince.value)
          }
          if (selectedTag.value) {
            filtered = filtered.filter((item: DataItem) => (item.tags || []).includes(selectedTag.value))
          }
          
          // 缓存结果
          searchCache = filtered
          searchCacheKeyword = currentKeyword
          totalCount.value = filtered.length
        } else {
          throw new Error(result.error || '未知错误')
        }
      }
      
      // 从缓存中分页获取数据
      const start = (currentPage.value - 1) * pageSize
      const pageData = searchCache.slice(start, start + pageSize)
      
      if (currentPage.value === 1) {
        dataList.value = pageData
      } else {
        dataList.value.push(...pageData)
      }
      
      hasMore.value = start + pageSize < searchCache.length
      
    } else {
      // 列表模式：获取所有学校+专业组合（无关键词时）
      const tags = selectedTag.value ? [selectedTag.value] : []
      const res = await wx.cloud.callFunction({
        name: 'data_api',
        data: {
          action: 'searchMajors',
          params: { 
            keyword: '', // 空关键词表示获取所有
            province: selectedProvince.value, 
            tags, 
            page: currentPage.value, 
            pageSize 
          }
        }
      }) as any
      result = res.result
      console.log('列表结果:', result)
      
      if (result.success) {
        const items: DataItem[] = (result.data || []).map((item: any) => ({
          school_code: item.school_code,
          school_name: item.school_name,
          major_code: item.major_code,
          major_name: item.major_name,
          type: item.type,
          college: item.college || '',
          province: item.province,
          tags: item.tags || [],
          latest_score: item.latest_score
        }))
        
        if (currentPage.value === 1) {
          dataList.value = items
        } else {
          dataList.value.push(...items)
        }
        
        totalCount.value = result.pagination?.total || result.total || items.length
        hasMore.value = currentPage.value < (result.pagination?.totalPages || 1)
      } else {
        throw new Error(result.error || '未知错误')
      }
    }
  } catch (error: any) {
    console.error('Fetch error:', error)
    uni.showToast({
      title: `数据请求失败: ${error.message || '网络错误'}`,
      icon: 'none',
      duration: 3000
    })
    // 发生错误时，重置hasMore
    hasMore.value = false
  } finally {
    isLoading.value = false
    isLoadingMore.value = false
    isRefreshing.value = false
  }
}

function onRefresh() {
  isRefreshing.value = true
  resetAndFetch()
}

function loadMore() {
  console.log('触发加载更多:', { hasMore: hasMore.value, isLoadingMore: isLoadingMore.value, currentPage: currentPage.value })
  if (!hasMore.value || isLoadingMore.value || isLoading.value) {
    console.log('跳过加载更多')
    return
  }
  currentPage.value++
  fetchData()
}

function getDisplayTags(tags?: string[]): string[] {
  if (!tags) return []
  const priority = ['985', '211', '双一流']
  return [...tags].sort((a, b) => priority.indexOf(a) - priority.indexOf(b)).slice(0, 3)
}

function getTagClass(tag: string): string {
  if (tag === '985' || tag === '211') return 'tag-priority'
  return 'tag-standard'
}

function goToDetail(item: DataItem) {
  const url = item.major_code 
    ? `/subpkg_school/detail?school_code=${item.school_code}&major_code=${item.major_code}`
    : `/subpkg_school/detail?school_code=${item.school_code}&name=${encodeURIComponent(item.school_name)}`
  uni.navigateTo({ url })
}

onMounted(fetchData)
</script>

<style lang="scss" scoped>
.search-container {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #F7F7F8;
}

.filter-header {
  background: #fff;
  padding: 20rpx 32rpx;
  border-bottom: 1rpx solid rgba(0,0,0,0.05);
}

.filter-row {
  display: flex;
  gap: 16rpx;
  margin-bottom: 20rpx;
}

.filter-pill {
  flex: 1;
  height: 64rpx;
  background: #F2F2F7;
  border-radius: 32rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4rpx;
  
  text {
    font-size: 24rpx;
    color: #1D1D1F;
    font-weight: 500;
  }
}

.search-box {
  height: 80rpx;
  background: #F2F2F7;
  border-radius: 40rpx;
  display: flex;
  align-items: center;
  padding: 0 32rpx;
  
  .search-input {
    flex: 1;
    margin-left: 12rpx;
    font-size: 28rpx;
  }
}

.list-scroll {
  flex: 1;
}

.list-content {
  padding: 24rpx 32rpx;
}

.stats-bar {
  margin-bottom: 24rpx;
  text { font-size: 24rpx; color: #86868B; }
}

.state-view {
  padding: 100rpx 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16rpx;
  text { font-size: 28rpx; color: #86868B; }
  .hint { font-size: 24rpx; color: #C7C7CC; }
}

// Card UI (iOS / Telegram Style)
.school-card {
  background: #FFFFFF;
  border-radius: 32rpx; // 16px
  padding: 40rpx; // 20px
  margin-bottom: 32rpx; // 16px
  box-shadow: 0 8rpx 40rpx rgba(0, 0, 0, 0.03);
  transition: all 0.2s ease;
  
  &:active {
    transform: scale(0.98);
    background: #F9F9FB;
  }
}

.card-inner {
  display: flex;
  align-items: center;
  gap: 24rpx;
}

.logo-box {
  width: 112rpx; // 56px
  height: 112rpx; // 56px
  background: #EFF6FF;
  border-radius: 28rpx; // 14px (Squircle)
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  
  text { 
    font-size: 40rpx; // 20px
    font-weight: 600; 
    color: #2563EB; 
  }
}

.info-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8rpx;
  overflow: hidden;
}

.school-name {
  font-size: 34rpx; // 17px
  font-weight: 600;
  color: #111827;
  display: block;
}

.tags-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}

.tag-pill {
  font-size: 22rpx; // 11px
  padding: 4rpx 16rpx;
  border-radius: 12rpx; // 6px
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

.location-row {
  display: flex;
  align-items: center;
  gap: 8rpx;
  
  .location-text {
    font-size: 26rpx; // 13px
    color: #9CA3AF;
  }
}

.action-arrow {
  display: flex;
  align-items: center;
  justify-content: center;
}

.score-preview {
  margin-top: 20rpx;
  padding-top: 20rpx;
  border-top: 1rpx solid #F3F4F6;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.score-info {
  display: flex;
  align-items: baseline;
  gap: 12rpx;
  
  .score-label {
    font-size: 24rpx;
    color: #9CA3AF;
  }
  
  .score-value {
    font-size: 32rpx;
    font-weight: 600;
    color: #2563EB;
  }
}

.major-hint {
  text {
    font-size: 22rpx;
    color: #9CA3AF;
    background: #F3F4F6;
    padding: 4rpx 12rpx;
    border-radius: 8rpx;
  }
}

.footer-loader {
  padding: 40rpx 0;
  text-align: center;
  text { font-size: 24rpx; color: #C7C7CC; }
}
</style>
