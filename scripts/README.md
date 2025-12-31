# 数据生成脚本

本目录包含用于生成院校和分数线数据的 Python 脚本。

## 📁 文件说明

- `gen_schools.py`: 生成院校数据（`database_schools.json`）
- `gen_scores.py`: 生成分数线数据（`database_scores_full.jsonl`）

## 🚀 使用方法

### 1. 安装依赖

```bash
pip install aiohttp openai tqdm
```

### 2. 配置 API Key

编辑脚本中的配置：

```python
API_KEY = "your-api-key"
BASE_URL = "https://dashscope.aliyuncs.com/compatible-mode/v1"
MODEL = "qwen-flash"
```

### 3. 运行脚本

```bash
# 生成院校数据
python gen_schools.py

# 生成分数线数据
python gen_scores.py
```

### 4. 同步数据到云函数

```bash
# 复制到云函数目录
cp database_schools.json ../cloudfunctions/ai_search/data/
cp database_schools.json ../cloudfunctions/data_api/data/
cp database_scores_full.jsonl ../cloudfunctions/ai_search/data/
cp database_scores_full.jsonl ../cloudfunctions/data_api/data/
```

## 📊 数据说明

### 院校数据格式

```json
{
  "code": "10001",
  "name": "北京大学",
  "province": "北京",
  "city": "北京",
  "tags": ["985", "211", "双一流"],
  "desc": "院校简介",
  "rank": 1
}
```

### 分数线数据格式

每行一个 JSON 对象（JSONL 格式）：

```json
{
  "school_code": "10001",
  "school_name": "北京大学",
  "major_code": "081200",
  "major_name": "计算机科学与技术",
  "type": "学硕",
  "college": "信息科学技术学院",
  "exam_subjects": ["101政治", "201英语一", "301数学一", "408计算机学科专业基础"],
  "history_scores": [
    {
      "year": 2024,
      "total": 380,
      "politics": 55,
      "english": 55,
      "math": 90,
      "pro_course": 90
    }
  ]
}
```

## ⚙️ 配置说明

### gen_schools.py

- `CONCURRENCY`: 并发请求数（默认 5）
- `MAX_RETRIES`: 最大重试次数（默认 3）
- `ALL_PROVINCES`: 省份列表（34 个省级行政区）

### gen_scores.py

- `CONCURRENCY`: 并发请求数（默认 20）
- `MAX_RETRIES`: 最大重试次数（默认 3）
- `YEARS`: 年份范围（默认 2020-2025）
- `MAJORS`: 专业列表（50+ 核心专业）

## 🔍 数据质量

- 数据来源于公开信息整理
- 使用 AI 生成和验证
- 包含去重和清洗逻辑
- 建议以官方发布为准

## 📝 注意事项

- 脚本运行时间较长（数小时），请耐心等待
- 建议在服务器或本地稳定网络环境下运行
- 数据文件较大，注意磁盘空间
- API 调用有费用，请注意控制

