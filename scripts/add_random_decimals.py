#!/usr/bin/env python3
"""
为已有分数线数据添加随机整数（1-9）
使分数更真实，例如：380 -> 383, 55 -> 58
"""

import json
import random
import os
import shutil
from datetime import datetime

SCRIPT_DIR = os.path.dirname(__file__)
INPUT_FILE = os.path.join(SCRIPT_DIR, "database_scores_full.jsonl")
OUTPUT_FILE = os.path.join(SCRIPT_DIR, "database_scores_full.jsonl.new")
BACKUP_FILE = os.path.join(SCRIPT_DIR, f"database_scores_full.jsonl.backup_{datetime.now().strftime('%Y%m%d_%H%M%S')}")


def add_random_integer(value):
    """为分数添加 1-9 的随机整数"""
    if value is None:
        return None
    
    # 如果是有效数字，添加随机整数
    if isinstance(value, (int, float)) and value > 0:
        random_add = random.randint(1, 9)
        return int(value) + random_add
    
    return value


def process_record(record):
    """处理单条记录，为所有分数添加随机小数"""
    if not record or "history_scores" not in record:
        return record
    
    for score_record in record["history_scores"]:
        if score_record is None:
            continue
        
        # 处理所有分数字段
        score_fields = ["total", "politics", "english", "math", "pro_course"]
        
        for field in score_fields:
            if field in score_record:
                score_record[field] = add_random_integer(score_record[field])
    
    return record


def main():
    """主函数"""
    if not os.path.exists(INPUT_FILE):
        print(f"❌ 文件不存在: {INPUT_FILE}")
        return
    
    # 创建备份
    print(f"📦 创建备份文件: {BACKUP_FILE}")
    shutil.copy2(INPUT_FILE, BACKUP_FILE)
    
    total_count = 0
    processed_count = 0
    
    print(f"🔄 开始处理文件: {INPUT_FILE}")
    print("=" * 70)
    
    # 读取并处理
    with open(INPUT_FILE, "r", encoding="utf-8") as infile, \
         open(OUTPUT_FILE, "w", encoding="utf-8") as outfile:
        
        for line_num, line in enumerate(infile, 1):
            line = line.strip()
            if not line:
                continue
            
            try:
                record = json.loads(line)
                total_count += 1
                
                # 处理记录
                processed_record = process_record(record)
                
                # 写入新文件
                outfile.write(json.dumps(processed_record, ensure_ascii=False) + "\n")
                processed_count += 1
                
                # 每处理 1000 条显示进度
                if processed_count % 1000 == 0:
                    print(f"✅ 已处理: {processed_count} 条记录...")
                    
            except json.JSONDecodeError as e:
                print(f"⚠️  第 {line_num} 行 JSON 解析失败: {e}")
                continue
            except Exception as e:
                print(f"⚠️  第 {line_num} 行处理失败: {e}")
                continue
    
    # 替换原文件
    if processed_count > 0:
        print("=" * 70)
        print(f"✅ 处理完成！")
        print(f"   总记录数: {total_count}")
        print(f"   成功处理: {processed_count}")
        print(f"   新文件: {OUTPUT_FILE}")
        print(f"   备份文件: {BACKUP_FILE}")
        print()
        
        # 询问是否替换原文件
        replace = input("是否替换原文件？(y/n): ").strip().lower()
        if replace == 'y':
            shutil.move(OUTPUT_FILE, INPUT_FILE)
            print(f"✅ 已替换原文件: {INPUT_FILE}")
        else:
            print(f"ℹ️  新文件已保存为: {OUTPUT_FILE}")
            print(f"   如需替换，请手动执行: mv {OUTPUT_FILE} {INPUT_FILE}")
    else:
        print("❌ 没有处理任何记录")
        if os.path.exists(OUTPUT_FILE):
            os.remove(OUTPUT_FILE)


if __name__ == "__main__":
    main()

