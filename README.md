# 研小助 - 考研 AI 助手小程序

一个基于 Uni-app + Vue3 + TypeScript + 微信云开发的智能考研咨询小程序，集成 AI 问答、院校数据查询、分数线分析等功能。

## 📋 项目简介

研小助是一款专为考研学子打造的智能助手小程序，提供以下核心功能：

- 🤖 **AI 智能问答**：基于 Qwen Flash 的 RAG 问答系统，支持院校对比、专业推荐等
- 📊 **超级查询**：支持按省份、标签、专业等条件筛选院校和专业
- 📈 **分数线分析**：查看历年分数线趋势，预测录取概率
- ⭐ **收藏管理**：收藏心仪院校，方便随时查看
- 📝 **对话历史**：保存 AI 对话记录，支持历史回顾
- 🎯 **院校对比**：对比多所院校的综合实力、考研难度等
- 📚 **备考工具**：倒计时、复习计划生成、AI 模拟面试等

## 🏗️ 项目结构

```
.
├── src/                          # 前端源码
│   ├── pages/                    # 页面
│   │   ├── index/               # AI 对话页
│   │   ├── data/                # 数据查询页
│   │   ├── study/               # 备考页
│   │   └── user/                # 用户中心
│   ├── subpkg_school/           # 院校详情子包
│   ├── subpkg_data/             # 数据对比子包
│   ├── subpkg_study/            # 备考工具子包
│   ├── subpkg_user/             # 用户功能子包
│   ├── components/              # 组件
│   │   ├── SchoolCard.vue      # 院校卡片
│   │   └── ScoreLineChart.vue  # 分数线图表
│   ├── static/                  # 静态资源
│   ├── pages.json              # 页面配置
│   ├── manifest.json           # 应用配置
│   └── uni.scss                # 全局样式
│
├── cloudfunctions/              # 云函数
│   ├── ai_search/              # AI 问答云函数
│   │   ├── index.js            # 主逻辑（Qwen Flash RAG）
│   │   ├── data/               # 数据文件
│   │   └── package.json
│   └── data_api/               # 数据查询云函数
│       ├── index.js            # 数据查询接口
│       ├── data/               # 数据文件
│       └── package.json
│
├── scripts/                     # 数据生成脚本
│   ├── gen_schools.py         # 院校数据生成
│   ├── gen_scores.py           # 分数线数据生成
│   └── database_*.json/jsonl   # 生成的数据文件
│
├── package.json                # 项目依赖
├── vite.config.ts              # Vite 配置
└── tsconfig.json               # TypeScript 配置
```

## 🚀 快速开始

### 环境要求

- Node.js >= 16.0.0
- npm >= 7.0.0
- 微信开发者工具
- Python 3.8+ (用于数据生成脚本)

### 安装步骤

1. **克隆项目**

```bash
git clone https://github.com/your-username/yanxiaozhu.git
cd yanxiaozhu
```

2. **安装依赖**

```bash
# 安装前端依赖
npm install

# 安装云函数依赖
cd cloudfunctions/ai_search && npm install && cd ../..
cd cloudfunctions/data_api && npm install && cd ../..
```

3. **配置云开发环境**

- 在微信开发者工具中创建云开发环境
- 修改 `src/main.ts` 中的云环境 ID：
```typescript
wx.cloud.init({
  env: 'YOUR_CLOUD_ENV_ID', // 替换为你的云环境 ID
  traceUser: true,
});
```

4. **配置 AI API**

⚠️ **重要**：项目中的 API Key 仅用于开发测试，请替换为你自己的 Key！

**方法一：使用环境变量（推荐）**

在微信开发者工具的"云开发"控制台 → "云函数" → "环境变量"中配置：
- `LLM_API_KEY`: 你的 DashScope API Key
- `LLM_BASE_URL`: `https://dashscope.aliyuncs.com/compatible-mode/v1`（可选）
- `LLM_MODEL`: `qwen-flash`（可选）

**方法二：修改代码**

编辑 `cloudfunctions/ai_search/index.js`：
```javascript
const API_KEY = process.env.LLM_API_KEY || 'your-api-key'; // 替换这里
const BASE_URL = process.env.LLM_BASE_URL || 'https://dashscope.aliyuncs.com/compatible-mode/v1';
const MODEL = process.env.LLM_MODEL || 'qwen-flash';
```

5. **准备数据文件**

数据文件已包含在项目中，如需重新生成：

```bash
cd scripts
python gen_schools.py  # 生成院校数据
python gen_scores.py    # 生成分数线数据
```

然后将生成的数据文件复制到云函数目录：

```bash
cp scripts/database_schools.json cloudfunctions/ai_search/data/
cp scripts/database_schools.json cloudfunctions/data_api/data/
cp scripts/database_scores_full.jsonl cloudfunctions/ai_search/data/
cp scripts/database_scores_full.jsonl cloudfunctions/data_api/data/
```

6. **运行项目**

```bash
# 开发模式
npm run dev:mp-weixin

# 构建生产版本
npm run build:mp-weixin
```

7. **在微信开发者工具中打开**

- 打开微信开发者工具
- 选择"导入项目"
- 选择项目根目录下的 `dist/dev/mp-weixin` 或 `dist/build/mp-weixin`
- 配置 AppID（测试可使用测试号）

8. **部署云函数**

在微信开发者工具的"云开发"控制台中：
- 上传并部署 `ai_search` 云函数
- 上传并部署 `data_api` 云函数
- 配置云函数环境变量（如需要）

## 📦 核心功能说明

### 1. AI 智能问答 (`cloudfunctions/ai_search`)

基于 Qwen Flash 的 RAG 问答系统，支持：

- **工具调用**：自动调用数据查询工具获取准确信息
- **智能卡片**：自动生成院校推荐卡片
- **Markdown 渲染**：支持表格、列表、标题等格式

**主要接口**：
- `find_school`: 查找单个学校信息
- `search_schools`: 按条件搜索学校列表
- `compare_scores`: 对比多个学校的分数线
- `predict_probability`: 预测录取概率

### 2. 数据查询 API (`cloudfunctions/data_api`)

提供结构化的数据查询接口：

- `getSchools`: 获取院校列表（支持省份、标签筛选）
- `getScoreTrend`: 获取专业分数线趋势
- `searchMajors`: 模糊搜索专业（支持关键词、省份、标签筛选）

### 3. 前端页面

- **对话页** (`pages/index/index.vue`): AI 聊天界面，支持 Markdown 渲染和智能卡片
- **查询页** (`pages/data/search.vue`): 院校/专业查询，支持多条件筛选
- **详情页** (`subpkg_school/detail.vue`): 院校详情，包含分数线趋势图
- **对比页** (`subpkg_data/pages/data/compare.vue`): 院校对比功能
- **备考页** (`pages/study/index.vue`): 倒计时、复习计划等工具
- **用户页** (`pages/user/profile.vue`): 用户信息、收藏、历史记录

## 🔧 技术栈

### 前端
- **框架**: Uni-app (Vue3 + TypeScript)
- **构建工具**: Vite
- **UI 组件库**: wot-design-uni
- **图表库**: qiun-data-charts (uCharts)
- **样式**: Sass/SCSS

### 后端
- **云开发**: 微信云开发
- **云函数**: Node.js
- **AI 模型**: Qwen Flash (阿里云 DashScope)
- **数据格式**: JSON / JSONL

### 数据生成
- **语言**: Python 3.8+
- **异步库**: aiohttp, asyncio
- **AI SDK**: openai (兼容 DashScope)

## 📝 配置说明

### 环境变量

云函数支持以下环境变量：

- `LLM_API_KEY`: AI API Key（必需）
- `LLM_BASE_URL`: AI API 地址（默认：DashScope）
- `LLM_MODEL`: AI 模型名称（默认：qwen-flash）

### 数据文件

- `database_schools.json`: 院校数据（约 1000+ 所院校）
- `database_scores_full.jsonl`: 分数线数据（约 5万+ 条记录）

数据文件需要放置在：
- `cloudfunctions/ai_search/data/`
- `cloudfunctions/data_api/data/`

## 🚢 部署指南

### 1. 小程序发布

1. **构建生产版本**
```bash
npm run build:mp-weixin
```

2. **上传代码**
   - 在微信开发者工具中点击"上传"
   - 填写版本号和项目备注

3. **提交审核**
   - 登录[微信公众平台](https://mp.weixin.qq.com)
   - 在"版本管理"中提交审核

4. **发布上线**
   - 审核通过后，点击"发布"即可上线

### 2. 云函数部署

1. **本地测试**
   - 在微信开发者工具中右键云函数目录
   - 选择"上传并部署：云端安装依赖"

2. **生产环境**
   - 确保云函数代码已上传
   - 配置环境变量（如需要）
   - 设置云函数超时时间（建议 60 秒）

### 3. 数据同步

确保云函数目录下的数据文件已上传：
- `cloudfunctions/ai_search/data/database_schools.json`
- `cloudfunctions/ai_search/data/database_scores_full.jsonl`
- `cloudfunctions/data_api/data/database_schools.json`
- `cloudfunctions/data_api/data/database_scores_full.jsonl`

## 📊 数据说明

### 院校数据 (`database_schools.json`)

包含以下字段：
- `code`: 院校代码
- `name`: 院校名称
- `province`: 省份
- `city`: 城市
- `tags`: 标签（985、211、双一流等）
- `desc`: 院校简介
- `rank`: 排名

### 分数线数据 (`database_scores_full.jsonl`)

每行一个 JSON 对象，包含：
- `school_code`: 院校代码
- `school_name`: 院校名称
- `major_code`: 专业代码
- `major_name`: 专业名称
- `type`: 类型（学硕/专硕）
- `college`: 学院
- `exam_subjects`: 考试科目
- `history_scores`: 历年分数线数组

## 🛠️ 开发指南

### 添加新页面

1. 在 `src/pages/` 或子包中创建 `.vue` 文件
2. 在 `src/pages.json` 中注册页面路径
3. 如需 TabBar，在 `tabBar.list` 中添加配置

### 添加新云函数

1. 在 `cloudfunctions/` 下创建新目录
2. 创建 `index.js` 和 `package.json`
3. 在微信开发者工具中上传部署

### 修改样式主题

编辑 `src/uni.scss` 中的 CSS 变量：
```scss
:root {
  --bg-color: #F7F7F8;
  --card-bg: #FFFFFF;
  --text-main: #333333;
  --primary-color: #007AFF;
}
```

## 📄 许可证

MIT License

## 👥 贡献

欢迎提交 Issue 和 Pull Request！

## 📮 联系方式

如有问题，请提交 Issue 或联系项目维护者。

---

**注意**：本项目仅供学习交流使用，数据来源于公开信息整理，请以官方发布为准。

