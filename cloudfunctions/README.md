# 云函数说明

本目录包含两个核心云函数：

## ai_search

AI 智能问答云函数，基于 Qwen Flash 实现 RAG 问答。

### 功能
- 智能问答：基于用户问题生成专业回复
- 工具调用：自动调用数据查询工具获取准确信息
- 卡片生成：自动生成院校推荐卡片
- Markdown 渲染：支持表格、列表等格式

### 配置
- `LLM_API_KEY`: AI API Key（必需）
- `LLM_BASE_URL`: API 地址（默认：DashScope）
- `LLM_MODEL`: 模型名称（默认：qwen-flash）

### 数据文件
- `data/database_schools.json`: 院校数据
- `data/database_scores_full.jsonl`: 分数线数据

## data_api

数据结构化查询云函数，提供院校和分数线数据查询接口。

### 接口
- `getSchools`: 获取院校列表
- `getScoreTrend`: 获取分数线趋势
- `searchMajors`: 搜索专业

### 数据文件
- `data/database_schools.json`: 院校数据
- `data/database_scores_full.jsonl`: 分数线数据

## 部署说明

1. 在微信开发者工具中右键云函数目录
2. 选择"上传并部署：云端安装依赖"
3. 配置环境变量（如需要）
