#!/usr/bin/env python3
"""
压缩 logo.png 文件
将 3.4MB 的 logo 压缩到 < 50KB
"""

import os
from PIL import Image

def compress_logo():
    logo_path = 'src/static/logo.png'
    
    if not os.path.exists(logo_path):
        print(f'❌ 文件不存在: {logo_path}')
        return
    
    # 获取原始文件大小
    original_size = os.path.getsize(logo_path) / (1024 * 1024)  # MB
    print(f'📦 原始文件大小: {original_size:.2f} MB')
    
    # 打开图片
    try:
        img = Image.open(logo_path)
        print(f'📐 原始尺寸: {img.size[0]}x{img.size[1]}')
        
        # 计算新尺寸（保持宽高比，最大边 200px）
        max_size = 200
        if img.size[0] > img.size[1]:
            new_size = (max_size, int(img.size[1] * max_size / img.size[0]))
        else:
            new_size = (int(img.size[0] * max_size / img.size[1]), max_size)
        
        print(f'📐 新尺寸: {new_size[0]}x{new_size[1]}')
        
        # 调整大小并使用高质量重采样
        img_resized = img.resize(new_size, Image.Resampling.LANCZOS)
        
        # 保存（优化压缩）
        img_resized.save(logo_path, 'PNG', optimize=True, compress_level=9)
        
        # 获取压缩后大小
        new_size_mb = os.path.getsize(logo_path) / 1024  # KB
        print(f'✅ 压缩完成！新文件大小: {new_size_mb:.2f} KB')
        print(f'📉 压缩率: {(1 - new_size_mb / (original_size * 1024)) * 100:.1f}%')
        
        if new_size_mb > 50:
            print('⚠️  警告: 文件仍然较大，建议进一步优化')
        else:
            print('✨ 文件大小符合要求！')
            
    except ImportError:
        print('❌ 需要安装 Pillow 库: pip install Pillow')
    except Exception as e:
        print(f'❌ 压缩失败: {e}')

if __name__ == '__main__':
    compress_logo()

