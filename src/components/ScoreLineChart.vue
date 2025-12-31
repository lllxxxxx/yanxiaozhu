<template>
  <view class="chart-container">
    <view class="chart-title" v-if="title">{{ title }}</view>
    
    <!-- 
      图表库说明：
      qiun-data-charts 需要通过 HBuilderX 插件市场安装，不是 npm 包
      当前使用数据表格作为临时展示，安装图表库后可替换为图表组件
      
      安装步骤：
      1. 打开 HBuilderX
      2. 工具 -> 插件安装
      3. 搜索 "qiun-data-charts"
      4. 选择 uni_modules 版本安装
    -->
    
    <!-- 临时方案：使用数据表格展示趋势 -->
    <view class="chart-placeholder" v-if="chartData && chartData.categories.length > 0">
      <view class="trend-table">
        <view class="table-header">
          <text class="col-year">年份</text>
          <text 
            v-for="(series, index) in chartData.series" 
            :key="index"
            class="col-series"
            :style="{ color: colors[index] || '#3B82F6' }"
          >{{ series.name }}</text>
        </view>
        <view 
          v-for="(year, yearIndex) in chartData.categories" 
          :key="yearIndex"
          class="table-row"
        >
          <text class="col-year">{{ year }}</text>
          <text 
            v-for="(series, seriesIndex) in chartData.series" 
            :key="seriesIndex"
            class="col-series"
            :style="{ color: colors[seriesIndex] || '#3B82F6' }"
          >{{ series.data[yearIndex] || '-' }}</text>
        </view>
      </view>
      
      <!-- 图例 -->
      <view class="chart-legend" v-if="showLegend && chartData?.series">
        <view 
          v-for="(item, index) in chartData.series" 
          :key="index"
          class="legend-item"
        >
          <view 
            class="legend-dot" 
            :style="{ background: colors[index] || '#3B82F6' }"
          ></view>
          <text>{{ item.name }}</text>
        </view>
      </view>
    </view>
    
    <!-- 空状态 -->
    <view v-else class="chart-empty">
      <text>暂无数据</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'

interface ChartData {
  categories: string[]
  series: Array<{
    name: string
    data: number[]
  }>
}

interface Props {
  chartData: ChartData | null
  title?: string
  showLegend?: boolean
  height?: number
  colors?: string[]
  canvasId?: string
}

const props = withDefaults(defineProps<Props>(), {
  title: '',
  showLegend: true,
  height: 400,
  colors: () => ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'],
  canvasId: () => `chart_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
})

// 计算颜色数组
const colors = computed(() => props.colors)
</script>

<style lang="scss" scoped>
.chart-container {
  background: #FAFBFC;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 24rpx;
}

.chart-title {
  font-size: 28rpx;
  font-weight: bold;
  color: #1a1a1a;
  margin-bottom: 20rpx;
  text-align: center;
}

.chart-placeholder {
  padding: 20rpx 0;
}

.trend-table {
  border: 1rpx solid #E5E7EB;
  border-radius: 12rpx;
  overflow: hidden;
}

.table-header, .table-row {
  display: flex;
  
  text {
    flex: 1;
    text-align: center;
    padding: 16rpx 8rpx;
    font-size: 24rpx;
  }
  
  .col-year {
    flex: 0.8;
    font-weight: bold;
  }
}

.table-header {
  background: #F5F7FA;
  
  text {
    color: #666;
    font-weight: bold;
  }
}

.table-row {
  border-top: 1rpx solid #E5E7EB;
  
  text {
    color: #333;
  }
}

.chart-empty {
  text-align: center;
  padding: 60rpx 0;
  
  text {
    font-size: 28rpx;
    color: #999;
  }
}

.chart-legend {
  display: flex;
  justify-content: center;
  align-items: center;
  flex-wrap: wrap;
  gap: 32rpx;
  margin-top: 24rpx;
  padding-top: 20rpx;
  border-top: 1rpx solid #E5E7EB;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 8rpx;
  
  .legend-dot {
    width: 16rpx;
    height: 16rpx;
    border-radius: 50%;
    flex-shrink: 0;
  }
  
  text {
    font-size: 24rpx;
    color: #6B7280;
  }
}
</style>

