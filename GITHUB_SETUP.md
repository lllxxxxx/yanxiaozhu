
# 准备提交到 GitHub

## 步骤：

1. 初始化 Git 仓库（已完成）
2. 添加文件到 Git
3. 提交代码
4. 在 GitHub 创建仓库
5. 关联远程仓库并推送

## 执行以下命令：

```bash
# 添加所有文件
git add .

# 提交
git commit -m "feat: 初始提交 - 研小助考研AI助手小程序"

# 在 GitHub 创建仓库后，关联远程仓库
git remote add origin https://github.com/your-username/yanxiaozhu.git

# 推送代码
git branch -M main
git push -u origin main
```

## 注意事项：

- 确保 .gitignore 已正确配置，不会提交敏感信息
- 不要提交 project.private.config.json（包含 AppID）
- 不要提交 API Key 等敏感信息
- 数据文件较大，建议使用 Git LFS 或单独管理

