# 贡献指南

感谢您对研小助项目的关注！我们欢迎各种形式的贡献。

## 🤝 如何贡献

### 报告问题

如果发现 Bug 或有功能建议，请：

1. 在 [GitHub Issues](https://github.com/your-username/yanxiaozhu/issues) 中搜索是否已有相关问题
2. 如果没有，创建新 Issue，包含：
   - 问题描述
   - 复现步骤
   - 预期行为
   - 实际行为
   - 环境信息（微信版本、小程序版本等）

### 提交代码

1. **Fork 项目**
   ```bash
   git clone https://github.com/your-username/yanxiaozhu.git
   cd yanxiaozhu
   ```

2. **创建分支**
   ```bash
   git checkout -b feature/your-feature-name
   ```

3. **开发**
   - 遵循项目代码风格
   - 添加必要的注释
   - 确保代码可以正常运行

4. **提交**
   ```bash
   git add .
   git commit -m "feat: 添加新功能描述"
   git push origin feature/your-feature-name
   ```

5. **创建 Pull Request**
   - 在 GitHub 上创建 PR
   - 详细描述改动内容
   - 关联相关 Issue（如有）

## 📝 代码规范

### 命名规范

- **文件/目录**: 小写字母，多个单词用连字符（kebab-case）
- **组件**: 大驼峰（PascalCase），如 `SchoolCard.vue`
- **函数/变量**: 小驼峰（camelCase），如 `getSchoolInfo`
- **常量**: 大写下划线（UPPER_SNAKE_CASE），如 `MAX_TOOL_CALLS`

### 代码风格

- 使用 TypeScript 类型注解
- 使用 ESLint 和 Prettier 格式化
- 函数添加 JSDoc 注释
- 组件添加必要的 props 和 emits 说明

### Git 提交规范

使用 [Conventional Commits](https://www.conventionalcommits.org/) 规范：

- `feat`: 新功能
- `fix`: 修复 Bug
- `docs`: 文档更新
- `style`: 代码格式调整
- `refactor`: 代码重构
- `perf`: 性能优化
- `test`: 测试相关
- `chore`: 构建/工具相关

示例：
```
feat: 添加院校对比功能
fix: 修复 AI 回复中的空行问题
docs: 更新部署文档
```

## 🎯 开发重点

### 优先级高的功能

- [ ] 性能优化（减少加载时间）
- [ ] 数据准确性提升
- [ ] UI/UX 改进
- [ ] 错误处理完善
- [ ] 单元测试覆盖

### 欢迎贡献的领域

- 数据源扩展（更多院校/专业数据）
- AI 能力增强（更智能的问答）
- 新功能开发（如学习计划、错题本等）
- 文档完善
- Bug 修复

## 📞 联系方式

如有问题，请：
- 提交 Issue
- 发送邮件（如有）
- 在 Discussions 中讨论

感谢您的贡献！🎉

