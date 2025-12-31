# 快速开始指南

5 分钟快速上手研小助项目。

## ⚡ 最简启动流程

### 1. 克隆项目

```bash
git clone https://github.com/your-username/yanxiaozhu.git
cd yanxiaozhu
```

### 2. 安装依赖

```bash
npm install
cd cloudfunctions/ai_search && npm install && cd ../..
cd cloudfunctions/data_api && npm install && cd ../..
```

### 3. 配置云环境

编辑 `src/main.ts`，填入你的云环境 ID：

```typescript
wx.cloud.init({
  env: 'your-cloud-env-id', // 替换这里
  traceUser: true,
});
```

### 4. 配置 API Key

编辑 `cloudfunctions/ai_search/index.js`，填入你的 API Key：

```javascript
const API_KEY = process.env.LLM_API_KEY || 'your-api-key'; // 替换这里
```

或在微信开发者工具中配置环境变量 `LLM_API_KEY`。

### 5. 运行项目

```bash
npm run dev:mp-weixin
```

### 6. 在微信开发者工具中打开

- 打开微信开发者工具
- 导入项目：选择 `dist/dev/mp-weixin` 目录
- 配置 AppID（测试可使用测试号）

### 7. 部署云函数

在微信开发者工具中：
- 右键 `cloudfunctions/ai_search` → "上传并部署：云端安装依赖"
- 右键 `cloudfunctions/data_api` → "上传并部署：云端安装依赖"

## ✅ 验证安装

1. 打开小程序，应该能看到欢迎界面
2. 尝试发送一条消息给 AI，应该能收到回复
3. 进入"检索"页面，应该能看到院校列表

## 🐛 常见问题

**Q: 提示"云函数不存在"**
A: 确保云函数已上传，且云环境 ID 配置正确。

**Q: AI 不回复**
A: 检查 API Key 是否正确，查看云函数日志。

**Q: 数据查询为空**
A: 确保数据文件已复制到云函数目录。

## 📚 下一步

- 查看 [README.md](./README.md) 了解完整功能
- 查看 [DEPLOY.md](./DEPLOY.md) 了解部署流程
- 查看 [CONTRIBUTING.md](./CONTRIBUTING.md) 了解如何贡献

---

**提示**：首次运行建议先阅读完整的 [README.md](./README.md)。

