# 部署指南

本文档详细说明如何将研小助小程序部署到生产环境。

## 📋 部署前准备

### 1. 账号准备

- [ ] 注册微信小程序账号（[微信公众平台](https://mp.weixin.qq.com)）
- [ ] 获取 AppID
- [ ] 开通微信云开发服务
- [ ] 创建云开发环境（获取环境 ID）

### 2. API 配置

- [ ] 注册阿里云 DashScope 账号
- [ ] 获取 API Key
- [ ] 确认 Qwen Flash 模型可用

### 3. 数据准备

确保以下数据文件已生成并放置在正确位置：
- `cloudfunctions/ai_search/data/database_schools.json`
- `cloudfunctions/ai_search/data/database_scores_full.jsonl`
- `cloudfunctions/data_api/data/database_schools.json`
- `cloudfunctions/data_api/data/database_scores_full.jsonl`

## 🚀 部署步骤

### 第一步：配置项目

1. **修改云环境 ID**

编辑 `src/main.ts`：
```typescript
wx.cloud.init({
  env: 'your-cloud-env-id', // 替换为你的云环境 ID
  traceUser: true,
});
```

2. **配置 AppID**

编辑 `src/manifest.json`，填入你的 AppID：
```json
{
  "mp-weixin": {
    "appid": "your-appid"
  }
}
```

或在 `project.config.json` 中配置：
```json
{
  "appid": "your-appid"
}
```

### 第二步：构建项目

```bash
# 安装依赖
npm install

# 构建生产版本
npm run build:mp-weixin
```

构建完成后，产物在 `dist/build/mp-weixin/` 目录。

### 第三步：上传云函数

#### 方法一：通过微信开发者工具

1. 打开微信开发者工具
2. 导入项目（选择 `dist/build/mp-weixin` 目录）
3. 在"云开发"控制台中：
   - 右键 `cloudfunctions/ai_search` → "上传并部署：云端安装依赖"
   - 右键 `cloudfunctions/data_api` → "上传并部署：云端安装依赖"

#### 方法二：通过命令行（需要云开发 CLI）

```bash
# 安装云开发 CLI
npm install -g @cloudbase/cli

# 登录
tcb login

# 部署云函数
cd cloudfunctions/ai_search
tcb fn deploy ai_search

cd ../data_api
tcb fn deploy data_api
```

### 第四步：配置云函数环境变量

在微信开发者工具的"云开发"控制台：

1. 进入"云函数" → "环境变量"
2. 添加以下变量：
   - `LLM_API_KEY`: 你的 DashScope API Key
   - `LLM_BASE_URL`: `https://dashscope.aliyuncs.com/compatible-mode/v1`（可选）
   - `LLM_MODEL`: `qwen-flash`（可选）

### 第五步：上传数据文件

确保云函数目录下的数据文件已上传：

1. 在"云开发"控制台 → "云存储"
2. 创建存储桶（如 `data`）
3. 上传以下文件：
   - `database_schools.json`
   - `database_scores_full.jsonl`

或者直接在云函数代码中读取本地文件（已包含在项目中）。

### 第六步：配置云函数权限

在"云开发"控制台 → "云函数" → "权限设置"：

- 确保云函数可被小程序调用
- 配置 IP 白名单（如需要）

### 第七步：上传小程序代码

1. 在微信开发者工具中点击"上传"
2. 填写版本号（如 `1.0.0`）
3. 填写项目备注
4. 点击"上传"

### 第八步：提交审核

1. 登录[微信公众平台](https://mp.weixin.qq.com)
2. 进入"版本管理" → "开发版本"
3. 点击"提交审核"
4. 填写审核信息：
   - 服务类目：教育 → 在线教育
   - 功能页面：选择主要功能页面
   - 标签：考研、教育、AI助手等

### 第九步：发布上线

审核通过后：
1. 在"版本管理" → "审核版本"中
2. 点击"发布"
3. 确认发布信息
4. 点击"确认发布"

## 🔍 部署检查清单

- [ ] 云环境 ID 已配置
- [ ] AppID 已配置
- [ ] 云函数已上传并部署
- [ ] 云函数环境变量已配置
- [ ] 数据文件已上传到云函数目录
- [ ] 小程序代码已上传
- [ ] 已提交审核
- [ ] 审核通过并发布

## 🐛 常见问题

### 1. 云函数调用失败

**问题**：提示"云函数不存在"或"调用失败"

**解决**：
- 检查云函数是否已上传
- 检查云函数名称是否正确
- 检查云环境 ID 是否匹配

### 2. AI 回复失败

**问题**：AI 不回复或报错

**解决**：
- 检查 API Key 是否正确
- 检查网络连接
- 查看云函数日志

### 3. 数据查询为空

**问题**：查询不到院校或分数线数据

**解决**：
- 检查数据文件是否已上传
- 检查数据文件格式是否正确
- 查看云函数日志

### 4. 页面跳转失败

**问题**：提示"页面不存在"

**解决**：
- 检查 `pages.json` 中的路径配置
- 检查子包路径是否正确
- 重新编译项目

## 📊 性能优化建议

1. **云函数优化**
   - 设置合理的超时时间（建议 60 秒）
   - 启用云函数缓存
   - 优化数据查询逻辑

2. **前端优化**
   - 使用子包加载，减少主包大小
   - 图片压缩优化
   - 启用代码压缩

3. **数据优化**
   - 数据文件压缩
   - 使用 CDN 加速（如需要）

## 🔐 安全建议

1. **API Key 安全**
   - 使用环境变量存储 API Key
   - 不要将 API Key 提交到代码仓库
   - 定期更换 API Key

2. **数据安全**
   - 敏感数据加密存储
   - 用户数据脱敏处理

3. **权限控制**
   - 配置云函数调用权限
   - 设置 IP 白名单（如需要）

## 📞 技术支持

如遇到部署问题，请：
1. 查看[微信小程序官方文档](https://developers.weixin.qq.com/miniprogram/dev/framework/)
2. 查看[微信云开发文档](https://developers.weixin.qq.com/miniprogram/dev/wxcloud/basis/getting-started.html)
3. 提交 Issue 或联系项目维护者

---

**最后更新**: 2025-12-31

