"""
考研院校数据库生成脚本

功能：利用 OpenAI 兼容 API 异步生成覆盖全国的考研院校基础库
特性：
- 覆盖全国 34 个省级行政区
- 并发控制防止 429 限流
- 自动重试机制
- JSON 清洗与容错
"""

import asyncio
import json
import os
import re
from typing import List, Dict, Any

from openai import AsyncOpenAI

# 尝试导入可选依赖
try:
    from tqdm.asyncio import tqdm_asyncio
    HAS_TQDM = True
except ImportError:
    HAS_TQDM = False
    print("提示: 安装 tqdm 可显示进度条 (pip install tqdm)")

# ============================================================
# 配置区
# ============================================================

API_KEY = "sk-9b269e0b1d8d410f9bcd8373e48c0842"
BASE_URL = "https://dashscope.aliyuncs.com/compatible-mode/v1"
MODEL = "qwen-flash"

# 并发控制
MAX_CONCURRENT_REQUESTS = 5  # 同时最多 5 个请求
MAX_RETRIES = 3              # 失败后最多重试 3 次
RETRY_DELAY = 2              # 重试间隔（秒）

# 中国全部 34 个省级行政区（含港澳台）
ALL_PROVINCES = [
    "北京", "天津", "河北", "山西", "内蒙古",
    "辽宁", "吉林", "黑龙江",
    "上海", "江苏", "浙江", "安徽", "福建", "江西", "山东",
    "河南", "湖北", "湖南", "广东", "广西", "海南",
    "重庆", "四川", "贵州", "云南", "西藏",
    "陕西", "甘肃", "青海", "宁夏", "新疆",
    "香港", "澳门", "台湾"
]

# 输出文件路径
OUTPUT_FILE = os.path.join(os.path.dirname(__file__), "database_schools.json")

# 初始化 OpenAI 客户端
client = AsyncOpenAI(
    api_key=API_KEY,
    base_url=BASE_URL,
)

# ============================================================
# 核心逻辑
# ============================================================

def build_prompt(province: str) -> str:
    """构建请求 Prompt"""
    return f"""你是一位考研信息专家。请列出【{province}】具有研究生招生资格的所有主要院校。

要求：
1. 请尽可能多地列出（目标 30-50 所），覆盖 985、211、双一流、普通一本、二本等各层次招生院校。
2. 如果该省份院校较少（如西藏、青海、港澳台），则列出全部即可。
3. 严格返回 JSON 数组，每个元素包含以下字段：
   - code: 院校代码（字符串，如 "10001"，必须准确）
   - name: 学校全称
   - province: "{province}"
   - city: 所在城市
   - tags: 标签数组，可选值包括 ["985", "211", "双一流", "自划线", "理工类", "综合类", "师范类", "医药类", "财经类", "农林类", "艺术类", "民族类", "军事类"]
   - desc: 300字以内的考研简介（包含王牌专业、学费范围、奖助学金特色）
   - rank: 该校在本省的综合排名预估（整数，1为最高）

4. 仅返回 JSON 数组，不要包含任何解释文字或 Markdown 标记。
"""


def extract_json_from_response(content: str) -> List[Dict[str, Any]]:
    """
    从 LLM 响应中提取 JSON 数组
    处理可能存在的 Markdown 代码块包裹
    """
    # 尝试直接解析
    try:
        data = json.loads(content)
        if isinstance(data, list):
            return data
        # 如果是对象，尝试提取其中的数组
        if isinstance(data, dict):
            for key, value in data.items():
                if isinstance(value, list):
                    return value
        return []
    except json.JSONDecodeError:
        pass

    # 尝试从 Markdown 代码块中提取
    patterns = [
        r'```json\s*(.*?)\s*```',
        r'```\s*(.*?)\s*```',
        r'\[\s*\{.*?\}\s*\]'
    ]
    
    for pattern in patterns:
        match = re.search(pattern, content, re.DOTALL)
        if match:
            try:
                json_str = match.group(1) if '```' in pattern else match.group(0)
                data = json.loads(json_str)
                if isinstance(data, list):
                    return data
                if isinstance(data, dict):
                    for key, value in data.items():
                        if isinstance(value, list):
                            return value
            except (json.JSONDecodeError, IndexError):
                continue

    print(f"  警告: 无法解析 JSON，原始内容前200字符: {content[:200]}")
    return []


async def fetch_province_schools(
    province: str,
    semaphore: asyncio.Semaphore
) -> List[Dict[str, Any]]:
    """
    按省份异步调用 API 生成院校数据
    包含并发控制和重试机制
    """
    async with semaphore:  # 并发控制
        for attempt in range(1, MAX_RETRIES + 1):
            try:
                response = await client.chat.completions.create(
                    model=MODEL,
                    messages=[
                        {
                            "role": "system",
                            "content": "你是一位专业的考研信息整理专家，负责生成准确、全面的院校数据库。请确保院校代码准确无误。"
                        },
                        {
                            "role": "user",
                            "content": build_prompt(province)
                        }
                    ],
                    temperature=0.5,
                    max_tokens=8000,
                    timeout=120,
                )
                
                content = response.choices[0].message.content
                schools = extract_json_from_response(content)
                
                # 确保每个学校都有 province 字段
                for school in schools:
                    if 'province' not in school:
                        school['province'] = province
                
                return schools

            except Exception as e:
                error_msg = str(e)
                if "429" in error_msg or "rate" in error_msg.lower():
                    # 限流，等待后重试
                    print(f"  {province}: 遇到限流，等待 {RETRY_DELAY * attempt} 秒后重试...")
                    await asyncio.sleep(RETRY_DELAY * attempt)
                else:
                    print(f"  {province}: 异常 - {error_msg[:100]} (尝试 {attempt}/{MAX_RETRIES})")
                    if attempt < MAX_RETRIES:
                        await asyncio.sleep(RETRY_DELAY)

        print(f"  {province}: 已达到最大重试次数，跳过")
        return []


async def main():
    """主函数"""
    if not API_KEY:
        print("=" * 60)
        print("错误: 请先在脚本中配置 API_KEY")
        print("=" * 60)
        return

    print("=" * 60)
    print("考研院校数据库生成器")
    print(f"目标省份: {len(ALL_PROVINCES)} 个")
    print(f"并发限制: {MAX_CONCURRENT_REQUESTS}")
    print(f"模型: {MODEL}")
    print(f"输出文件: {OUTPUT_FILE}")
    print("=" * 60)

    semaphore = asyncio.Semaphore(MAX_CONCURRENT_REQUESTS)
    
    tasks = [
        fetch_province_schools(province, semaphore)
        for province in ALL_PROVINCES
    ]
    
    if HAS_TQDM:
        results = await tqdm_asyncio.gather(
            *tasks,
            desc="生成进度",
            total=len(ALL_PROVINCES)
        )
    else:
        print("\n开始生成...")
        results = await asyncio.gather(*tasks)

    # 汇总数据
    all_schools = []
    province_stats = {}
    
    for province, schools in zip(ALL_PROVINCES, results):
        count = len(schools)
        province_stats[province] = count
        all_schools.extend(schools)

    # 保存文件
    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump(all_schools, f, ensure_ascii=False, indent=2)

    # 输出统计
    print("\n" + "=" * 60)
    print("生成完毕！统计信息：")
    print("=" * 60)
    
    for province, count in province_stats.items():
        status = "✓" if count > 0 else "✗"
        print(f"  {status} {province}: {count} 所")
    
    print("-" * 60)
    print(f"总计: {len(all_schools)} 所院校")
    print(f"数据已保存至: {OUTPUT_FILE}")
    print("=" * 60)


if __name__ == "__main__":
    asyncio.run(main())
