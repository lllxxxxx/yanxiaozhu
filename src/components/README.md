# 组件使用说明

## 📦 组件列表

### 1. SchoolCard - 学校推荐卡片

**路径**: `src/components/SchoolCard.vue`

**用途**: 在 AI 对话窗口中显示学校推荐卡片

**Props**:

```typescript
interface SchoolCardData {
  code?: string          // 院校代码
  name: string           // 学校名称（必需）
  province?: string      // 省份
  city?: string          // 城市
  tags?: string[]        // 标签数组（985/211/双一流等）
  latest_score?: number  // 最新分数线
  probability?: 'rush' | 'stable' | 'safe'  // 录取概率：冲/稳/保
}
```

**使用示例**:

```vue
<template>
  <SchoolCard :schoolData="schoolInfo" />
</template>

<script setup>
import { ref } from 'vue'

const schoolInfo = ref({
  code: '10001',
  name: '北京大学',
  province: '北京',
  city: '北京',
  tags: ['985', '211', '双一流'],
  latest_score: 380,
  probability: 'rush'
})
</script>
```

**特性**:
- ✅ 自动显示学校首字母 Logo
- ✅ 智能标签排序（985/211 优先显示）
- ✅ 概率标签颜色区分（冲=红，稳=橙，保=绿）
- ✅ 点击自动跳转到详情页

---

### 2. ScoreLineChart - 分数趋势图

**路径**: `src/components/ScoreLineChart.vue`

**用途**: 在学校详情页显示分数线趋势折线图

**Props**:

```typescript
interface Props {
  chartData: ChartData | null    // 图表数据（必需）
  title?: string                 // 图表标题
  showLegend?: boolean          // 是否显示图例（默认 true）
  height?: number               // 图表高度（默认 400）
  colors?: string[]             // 线条颜色数组
  canvasId?: string             // Canvas ID（自动生成）
}
```

**数据格式**:

```typescript
interface ChartData {
  categories: string[]  // X 轴：年份数组，如 ['2020', '2021', '2022']
  series: Array<{
    name: string        // 系列名称，如 '总分线'
    data: number[]      // 数据数组，如 [350, 360, 365]
  }>
}
```

**使用示例**:

```vue
<template>
  <ScoreLineChart
    :chartData="chartData"
    title="分数线趋势图 (2020-2025)"
    :showLegend="true"
    :colors="['#3B82F6', '#10B981', '#F59E0B']"
  />
</template>

<script setup>
import { ref } from 'vue'

const chartData = ref({
  categories: ['2020', '2021', '2022', '2023', '2024', '2025'],
  series: [
    {
      name: '总分线',
      data: [350, 355, 360, 365, 370, 375]
    },
    {
      name: '英语线',
      data: [50, 52, 53, 55, 55, 56]
    },
    {
      name: '数学线',
      data: [80, 82, 85, 85, 88, 90]
    }
  ]
})
</script>
```

**特性**:
- ✅ 平滑曲线（curve 类型）
- ✅ 隐藏多余网格线
- ✅ 点击显示 Tooltip
- ✅ 自动计算 Y 轴范围
- ✅ 自定义图例显示

---

## 🔧 自动导入配置

组件已配置在 `pages.json` 的 `easycom` 中，无需手动导入：

```json
{
  "easycom": {
    "custom": {
      "^SchoolCard$": "@/components/SchoolCard.vue",
      "^ScoreLineChart$": "@/components/ScoreLineChart.vue"
    }
  }
}
```

**使用方式**：直接在模板中使用，无需 `import`

```vue
<template>
  <!-- 直接使用，无需导入 -->
  <SchoolCard :schoolData="data" />
  <ScoreLineChart :chartData="chartData" />
</template>
```

---

## 📝 注意事项

### SchoolCard

1. **跳转路径**: 组件内部使用 `/subpkg_school/detail` 路径
2. **必需字段**: `name` 字段为必需，其他为可选
3. **概率标签**: 如果不提供 `probability`，显示默认的"查看"标签

### ScoreLineChart

1. **依赖库**: 需要先安装 `qiun-data-charts`
   ```bash
   npm install qiun-data-charts
   ```
2. **数据格式**: 确保 `chartData` 符合接口定义
3. **Canvas ID**: 如果不提供，会自动生成唯一 ID

---

## 🎨 样式定制

两个组件都使用 `scoped` 样式，如需定制：

1. **SchoolCard**: 修改 `src/components/SchoolCard.vue` 中的样式
2. **ScoreLineChart**: 修改 `src/components/ScoreLineChart.vue` 中的样式

或使用深度选择器覆盖：

```vue
<style>
:deep(.school-card) {
  /* 覆盖样式 */
}
</style>
```

