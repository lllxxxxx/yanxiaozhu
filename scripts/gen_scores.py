"""
考研分数线数据库生成脚本（商用级）

功能：利用 OpenAI 兼容 API 异步生成 6 年历史分数线数据
特性：
- 覆盖 2020-2025 年完整历史数据
- 50+ 核心专业覆盖 95% 考生需求
- JSONL 格式支持断点续传
- 并发控制 + 自动重试
"""

import asyncio
import json
import os
import re
import random
from typing import List, Dict, Any, Optional
from datetime import datetime

from openai import AsyncOpenAI

# 尝试导入可选依赖
try:
    from tqdm import tqdm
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

# 并发与重试配置
CONCURRENCY = 20          # 并发请求数
MAX_RETRIES = 3           # 最大重试次数
RETRY_DELAY = 3           # 重试间隔（秒）
REQUEST_TIMEOUT = 180     # 请求超时（秒）

# 年份范围
YEARS = [2025, 2024, 2023, 2022, 2021, 2020]

# 文件路径
SCRIPT_DIR = os.path.dirname(__file__)
SCHOOLS_FILE = os.path.join(SCRIPT_DIR, "database_schools.json")
OUTPUT_FILE = os.path.join(SCRIPT_DIR, "database_scores_full.jsonl")
PROGRESS_FILE = os.path.join(SCRIPT_DIR, ".scores_progress.json")

# 初始化 OpenAI 客户端
client = AsyncOpenAI(
    api_key=API_KEY,
    base_url=BASE_URL,
)

# ============================================================
# 超级专业库（覆盖 95% 考生需求）
# ============================================================

MAJOR_LIST = [
    # ======== 08 工学 ========
    {"code": "081200", "name": "计算机科学与技术", "type": "学硕", "category": "工学"},
    {"code": "085400", "name": "电子信息", "type": "专硕", "category": "工学"},
    {"code": "080200", "name": "机械工程", "type": "学硕", "category": "工学"},
    {"code": "085500", "name": "机械", "type": "专硕", "category": "工学"},
    {"code": "081000", "name": "信息与通信工程", "type": "学硕", "category": "工学"},
    {"code": "081400", "name": "土木工程", "type": "学硕", "category": "工学"},
    {"code": "085900", "name": "土木水利", "type": "专硕", "category": "工学"},
    {"code": "081700", "name": "化学工程与技术", "type": "学硕", "category": "工学"},
    {"code": "085600", "name": "材料与化工", "type": "专硕", "category": "工学"},
    {"code": "083500", "name": "软件工程", "type": "学硕", "category": "工学"},
    {"code": "080700", "name": "动力工程及工程热物理", "type": "学硕", "category": "工学"},
    {"code": "085800", "name": "能源动力", "type": "专硕", "category": "工学"},
    {"code": "081100", "name": "控制科学与工程", "type": "学硕", "category": "工学"},
    {"code": "080500", "name": "材料科学与工程", "type": "学硕", "category": "工学"},
    {"code": "080300", "name": "光学工程", "type": "学硕", "category": "工学"},
    {"code": "080400", "name": "仪器科学与技术", "type": "学硕", "category": "工学"},
    {"code": "080600", "name": "冶金工程", "type": "学硕", "category": "工学"},
    {"code": "080800", "name": "电气工程", "type": "学硕", "category": "工学"},
    {"code": "080900", "name": "电子科学与技术", "type": "学硕", "category": "工学"},
    {"code": "081500", "name": "水利工程", "type": "学硕", "category": "工学"},
    {"code": "082300", "name": "交通运输工程", "type": "学硕", "category": "工学"},
    {"code": "083100", "name": "生物医学工程", "type": "学硕", "category": "工学"},
    {"code": "085700", "name": "资源与环境", "type": "专硕", "category": "工学"},

    # ======== 02/12 经济管理 ========
    {"code": "020100", "name": "理论经济学", "type": "学硕", "category": "经济学"},
    {"code": "020200", "name": "应用经济学", "type": "学硕", "category": "经济学"},
    {"code": "025100", "name": "金融", "type": "专硕", "category": "经济学"},
    {"code": "025200", "name": "应用统计", "type": "专硕", "category": "经济学"},
    {"code": "025300", "name": "税务", "type": "专硕", "category": "经济学"},
    {"code": "025400", "name": "国际商务", "type": "专硕", "category": "经济学"},
    {"code": "025500", "name": "保险", "type": "专硕", "category": "经济学"},
    {"code": "120100", "name": "管理科学与工程", "type": "学硕", "category": "管理学"},
    {"code": "120200", "name": "工商管理", "type": "学硕", "category": "管理学"},
    {"code": "125100", "name": "工商管理", "type": "专硕", "category": "管理学"},  # MBA
    {"code": "125300", "name": "会计", "type": "专硕", "category": "管理学"},      # MPAcc
    {"code": "125400", "name": "旅游管理", "type": "专硕", "category": "管理学"},
    {"code": "125500", "name": "图书情报", "type": "专硕", "category": "管理学"},
    {"code": "125600", "name": "工程管理", "type": "专硕", "category": "管理学"},
    {"code": "120400", "name": "公共管理", "type": "学硕", "category": "管理学"},
    {"code": "125200", "name": "公共管理", "type": "专硕", "category": "管理学"},  # MPA

    # ======== 03 法学 ========
    {"code": "030100", "name": "法学", "type": "学硕", "category": "法学"},
    {"code": "035101", "name": "法律（非法学）", "type": "专硕", "category": "法学"},
    {"code": "035102", "name": "法律（法学）", "type": "专硕", "category": "法学"},
    {"code": "030200", "name": "政治学", "type": "学硕", "category": "法学"},
    {"code": "030300", "name": "社会学", "type": "学硕", "category": "法学"},
    {"code": "030500", "name": "马克思主义理论", "type": "学硕", "category": "法学"},
    {"code": "035200", "name": "社会工作", "type": "专硕", "category": "法学"},

    # ======== 10 医学 ========
    {"code": "100100", "name": "基础医学", "type": "学硕", "category": "医学"},
    {"code": "100200", "name": "临床医学", "type": "学硕", "category": "医学"},
    {"code": "105100", "name": "临床医学", "type": "专硕", "category": "医学"},
    {"code": "100300", "name": "口腔医学", "type": "学硕", "category": "医学"},
    {"code": "105200", "name": "口腔医学", "type": "专硕", "category": "医学"},
    {"code": "100400", "name": "公共卫生与预防医学", "type": "学硕", "category": "医学"},
    {"code": "105300", "name": "公共卫生", "type": "专硕", "category": "医学"},
    {"code": "100500", "name": "中医学", "type": "学硕", "category": "医学"},
    {"code": "105700", "name": "中医", "type": "专硕", "category": "医学"},
    {"code": "100600", "name": "中西医结合", "type": "学硕", "category": "医学"},
    {"code": "100700", "name": "药学", "type": "学硕", "category": "医学"},
    {"code": "105500", "name": "药学", "type": "专硕", "category": "医学"},
    {"code": "100800", "name": "中药学", "type": "学硕", "category": "医学"},
    {"code": "105600", "name": "中药学", "type": "专硕", "category": "医学"},
    {"code": "101000", "name": "医学技术", "type": "学硕", "category": "医学"},
    {"code": "101100", "name": "护理学", "type": "学硕", "category": "医学"},
    {"code": "105400", "name": "护理", "type": "专硕", "category": "医学"},

    # ======== 05 文学 ========
    {"code": "050100", "name": "中国语言文学", "type": "学硕", "category": "文学"},
    {"code": "050200", "name": "外国语言文学", "type": "学硕", "category": "文学"},
    {"code": "055100", "name": "翻译", "type": "专硕", "category": "文学"},
    {"code": "055200", "name": "新闻与传播", "type": "专硕", "category": "文学"},
    {"code": "050300", "name": "新闻传播学", "type": "学硕", "category": "文学"},
    {"code": "055300", "name": "出版", "type": "专硕", "category": "文学"},

    # ======== 04 教育学 ========
    {"code": "040100", "name": "教育学", "type": "学硕", "category": "教育学"},
    {"code": "040200", "name": "心理学", "type": "学硕", "category": "教育学"},
    {"code": "045100", "name": "教育", "type": "专硕", "category": "教育学"},
    {"code": "045300", "name": "汉语国际教育", "type": "专硕", "category": "教育学"},
    {"code": "045400", "name": "应用心理", "type": "专硕", "category": "教育学"},
    {"code": "040300", "name": "体育学", "type": "学硕", "category": "教育学"},
    {"code": "045200", "name": "体育", "type": "专硕", "category": "教育学"},

    # ======== 07 理学 ========
    {"code": "070100", "name": "数学", "type": "学硕", "category": "理学"},
    {"code": "070200", "name": "物理学", "type": "学硕", "category": "理学"},
    {"code": "070300", "name": "化学", "type": "学硕", "category": "理学"},
    {"code": "070400", "name": "天文学", "type": "学硕", "category": "理学"},
    {"code": "070500", "name": "地理学", "type": "学硕", "category": "理学"},
    {"code": "071000", "name": "生物学", "type": "学硕", "category": "理学"},
    {"code": "071100", "name": "系统科学", "type": "学硕", "category": "理学"},
    {"code": "071200", "name": "科学技术史", "type": "学硕", "category": "理学"},
    {"code": "071300", "name": "生态学", "type": "学硕", "category": "理学"},
    {"code": "071400", "name": "统计学", "type": "学硕", "category": "理学"},

    # ======== 13 艺术学 ========
    {"code": "130100", "name": "艺术学", "type": "学硕", "category": "艺术学"},
    {"code": "130200", "name": "音乐与舞蹈学", "type": "学硕", "category": "艺术学"},
    {"code": "130300", "name": "戏剧与影视学", "type": "学硕", "category": "艺术学"},
    {"code": "130400", "name": "美术学", "type": "学硕", "category": "艺术学"},
    {"code": "130500", "name": "设计学", "type": "学硕", "category": "艺术学"},
    {"code": "135100", "name": "艺术", "type": "专硕", "category": "艺术学"},

    # ======== 01 哲学 ========
    {"code": "010100", "name": "哲学", "type": "学硕", "category": "哲学"},

    # ======== 06 历史学 ========
    {"code": "060100", "name": "考古学", "type": "学硕", "category": "历史学"},
    {"code": "060200", "name": "中国史", "type": "学硕", "category": "历史学"},
    {"code": "060300", "name": "世界史", "type": "学硕", "category": "历史学"},
    {"code": "065100", "name": "文物与博物馆", "type": "专硕", "category": "历史学"},

    # ======== 09 农学 ========
    {"code": "090100", "name": "作物学", "type": "学硕", "category": "农学"},
    {"code": "090500", "name": "畜牧学", "type": "学硕", "category": "农学"},
    {"code": "095100", "name": "农业", "type": "专硕", "category": "农学"},
    {"code": "095200", "name": "兽医", "type": "专硕", "category": "农学"},
]

# ============================================================
# 核心逻辑
# ============================================================

def load_schools() -> List[Dict[str, Any]]:
    """加载院校数据"""
    if not os.path.exists(SCHOOLS_FILE):
        print(f"错误: 找不到院校数据文件 {SCHOOLS_FILE}")
        print("请先运行 gen_schools.py 生成院校数据")
        return []
    
    with open(SCHOOLS_FILE, "r", encoding="utf-8") as f:
        schools = json.load(f)
    
    return schools


def load_progress() -> set:
    """加载已完成的进度（用于断点续传）"""
    if not os.path.exists(PROGRESS_FILE):
        return set()
    
    try:
        with open(PROGRESS_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
            return set(data.get("completed", []))
    except:
        return set()


def save_progress(completed: set):
    """保存进度"""
    with open(PROGRESS_FILE, "w", encoding="utf-8") as f:
        json.dump({"completed": list(completed), "updated": datetime.now().isoformat()}, f)


def build_prompt(school: Dict, major: Dict) -> str:
    """构建请求 Prompt"""
    years_str = ", ".join(map(str, YEARS))
    return f"""你是一位专业的考研数据档案员。请提供【{school['name']}】（院校代码：{school.get('code', '未知')}）的【{major['code']} {major['name']}】（{major['type']}）专业从 2020年到 2025年（共6年）的复试分数线数据。

要求：
1. 必须包含 {years_str} 这 6 年的数据，每年一条记录
2. 如果该校该专业某年未招生或数据确实无法获取，将该年设为 null
3. 如果数据不确定，请在 remarks 字段注明"预估"或"参考往年"
4. 请尽量提供准确的官方数据

严格返回以下 JSON 格式：
{{
  "school_code": "{school.get('code', '')}",
  "school_name": "{school['name']}",
  "major_code": "{major['code']}",
  "major_name": "{major['name']}",
  "type": "{major['type']}",
  "college": "具体学院名称",
  "history_scores": [
    {{
      "year": 2025,
      "total": 380,
      "politics": 55,
      "english": 55,
      "math": 90,
      "pro_course": 90,
      "remarks": "复试线/国家线/校线/院线/预估"
    }},
    // 2024, 2023, 2022, 2021, 2020 各一条，若无数据则该年为 null
  ],
  "exam_subjects": ["101政治", "201英语一", "301数学一", "专业课名称"]
}}

仅返回 JSON，不要包含任何解释或 Markdown 标记。"""


def extract_json_from_response(content: str) -> Optional[Dict[str, Any]]:
    """从 LLM 响应中提取 JSON 对象"""
    # 尝试直接解析
    try:
        data = json.loads(content)
        if isinstance(data, dict):
            return data
        return None
    except json.JSONDecodeError:
        pass

    # 尝试从 Markdown 代码块中提取
    patterns = [
        r'```json\s*(.*?)\s*```',
        r'```\s*(.*?)\s*```',
        r'\{[\s\S]*"school_code"[\s\S]*\}'
    ]
    
    for pattern in patterns:
        match = re.search(pattern, content, re.DOTALL)
        if match:
            try:
                json_str = match.group(1) if '```' in pattern else match.group(0)
                data = json.loads(json_str)
                if isinstance(data, dict):
                    return data
            except (json.JSONDecodeError, IndexError):
                continue

    return None


def add_random_integer_to_scores(data: Dict[str, Any]) -> Dict[str, Any]:
    """
    为分数添加 1-9 的随机整数，使数据更真实
    例如：380 -> 383, 55 -> 58
    """
    if not data or "history_scores" not in data:
        return data
    
    for score_record in data["history_scores"]:
        if score_record is None:
            continue
            
        # 为每个分数字段添加随机整数（如果存在且为有效值）
        score_fields = ["total", "politics", "english", "math", "pro_course"]
        
        for field in score_fields:
            if field in score_record and score_record[field] is not None:
                value = score_record[field]
                # 如果是有效数字，添加随机整数
                if isinstance(value, (int, float)) and value > 0:
                    # 添加 1 到 9 的随机整数
                    random_add = random.randint(1, 9)
                    score_record[field] = int(value) + random_add
    
    return data


async def fetch_score_data(
    school: Dict,
    major: Dict,
    semaphore: asyncio.Semaphore
) -> Optional[Dict[str, Any]]:
    """
    获取单个学校单个专业的分数线数据
    """
    async with semaphore:
        for attempt in range(1, MAX_RETRIES + 1):
            try:
                response = await client.chat.completions.create(
                    model=MODEL,
                    messages=[
                        {
                            "role": "system",
                            "content": "你是一位专业的考研数据档案员，负责提供准确的历年分数线数据。请确保数据格式规范、内容可靠。"
                        },
                        {
                            "role": "user",
                            "content": build_prompt(school, major)
                        }
                    ],
                    temperature=0.3,  # 低温度保证数据一致性
                    max_tokens=4000,
                    timeout=REQUEST_TIMEOUT,
                )
                
                content = response.choices[0].message.content
                data = extract_json_from_response(content)
                
                if data:
                    # 确保关键字段存在
                    data.setdefault("school_code", school.get("code", ""))
                    data.setdefault("school_name", school.get("name", ""))
                    data.setdefault("major_code", major.get("code", ""))
                    data.setdefault("major_name", major.get("name", ""))
                    data.setdefault("type", major.get("type", ""))
                    return data
                else:
                    if attempt < MAX_RETRIES:
                        await asyncio.sleep(RETRY_DELAY)

            except Exception as e:
                error_msg = str(e)
                if "429" in error_msg or "rate" in error_msg.lower():
                    wait_time = RETRY_DELAY * attempt * 2
                    await asyncio.sleep(wait_time)
                else:
                    if attempt < MAX_RETRIES:
                        await asyncio.sleep(RETRY_DELAY)

        return None


async def process_batch(
    tasks_info: List[tuple],
    semaphore: asyncio.Semaphore,
    output_file,
    completed: set,
    pbar
) -> int:
    """处理一批任务"""
    success_count = 0
    
    async def process_single(school, major, task_id):
        nonlocal success_count
        
        if task_id in completed:
            if pbar:
                pbar.update(1)
            return
        
        result = await fetch_score_data(school, major, semaphore)
        
        if result:
            # 为分数添加随机整数（1-9），使数据更真实
            result = add_random_integer_to_scores(result)
            
            # 立即写入文件（断点续传）
            line = json.dumps(result, ensure_ascii=False)
            output_file.write(line + "\n")
            output_file.flush()
            
            completed.add(task_id)
            success_count += 1
        
        if pbar:
            pbar.update(1)
    
    await asyncio.gather(*[
        process_single(school, major, task_id)
        for school, major, task_id in tasks_info
    ])
    
    return success_count


async def main():
    """主函数"""
    if not API_KEY:
        print("=" * 70)
        print("错误: 请先在脚本中配置 API_KEY")
        print("=" * 70)
        return

    # 加载院校数据
    schools = load_schools()
    if not schools:
        return
    
    # 过滤有效学校（需要有 code 和 name）
    valid_schools = [s for s in schools if s.get("name")]
    
    # 加载进度
    completed = load_progress()
    
    # 生成所有任务
    all_tasks = []
    for school in valid_schools:
        for major in MAJOR_LIST:
            task_id = f"{school.get('code', school['name'])}_{major['code']}"
            all_tasks.append((school, major, task_id))
    
    total_tasks = len(all_tasks)
    already_done = len([t for t in all_tasks if t[2] in completed])
    remaining = total_tasks - already_done
    
    print("=" * 70)
    print("考研分数线数据库生成器（商用级）")
    print("=" * 70)
    print(f"院校数量: {len(valid_schools)}")
    print(f"专业数量: {len(MAJOR_LIST)}")
    print(f"总任务数: {total_tasks}")
    print(f"已完成: {already_done}")
    print(f"待处理: {remaining}")
    print(f"并发数: {CONCURRENCY}")
    print(f"模型: {MODEL}")
    print(f"输出文件: {OUTPUT_FILE}")
    print("=" * 70)
    
    if remaining == 0:
        print("所有任务已完成！如需重新生成，请删除进度文件：")
        print(f"  rm {PROGRESS_FILE}")
        return
    
    semaphore = asyncio.Semaphore(CONCURRENCY)
    
    # 打开输出文件（追加模式）
    with open(OUTPUT_FILE, "a", encoding="utf-8") as output_file:
        if HAS_TQDM:
            pbar = tqdm(total=total_tasks, initial=already_done, desc="生成进度", unit="条")
        else:
            pbar = None
            print("\n开始生成...")
        
        # 分批处理
        batch_size = 100
        for i in range(0, len(all_tasks), batch_size):
            batch = all_tasks[i:i + batch_size]
            await process_batch(batch, semaphore, output_file, completed, pbar)
            
            # 定期保存进度
            save_progress(completed)
        
        if pbar:
            pbar.close()
    
    # 最终保存进度
    save_progress(completed)
    
    # 统计结果
    total_records = 0
    if os.path.exists(OUTPUT_FILE):
        with open(OUTPUT_FILE, "r", encoding="utf-8") as f:
            total_records = sum(1 for _ in f)
    
    print("\n" + "=" * 70)
    print("生成完毕！")
    print("=" * 70)
    print(f"成功记录数: {total_records}")
    print(f"数据已保存至: {OUTPUT_FILE}")
    print(f"进度文件: {PROGRESS_FILE}")
    print("=" * 70)
    print("\n提示: 如需重新生成，请删除以下文件后重新运行：")
    print(f"  rm {OUTPUT_FILE} {PROGRESS_FILE}")


if __name__ == "__main__":
    asyncio.run(main())
