# 安全说明

## 🔐 敏感信息处理

### 不要提交到 Git 的内容

以下文件/信息**不应**提交到代码仓库：

1. **API Keys**
   - `cloudfunctions/ai_search/index.js` 中的硬编码 API Key
   - 使用环境变量或云函数配置

2. **AppID**
   - `project.private.config.json`（已在 .gitignore 中排除）
   - `src/manifest.json` 中的 AppID（如包含）

3. **云环境 ID**
   - `src/main.ts` 中的云环境 ID（建议使用配置）

### 安全建议

1. **使用环境变量**
   ```javascript
   // 推荐：使用环境变量
   const API_KEY = process.env.LLM_API_KEY;
   ```

2. **使用云函数配置**
   - 在微信开发者工具中配置环境变量
   - 不要将 API Key 硬编码在代码中

3. **代码审查**
   - 提交前检查是否包含敏感信息
   - 使用 `git diff` 检查改动

### 检查清单

提交代码前，请确认：

- [ ] 没有硬编码的 API Key
- [ ] `project.private.config.json` 已排除
- [ ] 没有云环境 ID 等敏感信息
- [ ] `.gitignore` 配置正确

## 🛡️ 数据安全

- 用户数据加密存储
- 敏感数据脱敏处理
- 遵守数据保护法规

## 📞 报告安全问题

如发现安全问题，请：
1. 不要公开披露
2. 通过 Issue 或邮件联系维护者
3. 提供详细的问题描述

---

**重要**：首次提交前，请仔细检查代码中是否包含敏感信息！

