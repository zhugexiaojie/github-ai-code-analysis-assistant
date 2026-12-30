# Agent 指南

- 先读 `README.md` 和 `docs/TECHNICAL.md`，检查 `git status -sb` 并保留现有改动。
- `.user.js` 是唯一执行源；Markdown 快照是参考材料，不能替代它。
- 保持 `@match` 限定在 GitHub，维持 `@grant none`；新增外部服务使用普通链接并在 README 说明。
- 不加入 API token、cookie 读取、持久化凭据或未说明的网络请求。
- 检查命令：`node --check "GitHub AI 代码分析助手.user.js"`。没有自动化浏览器测试。
- 工作区干净时可 `git pull --ff-only origin main`；仅在用户要求时提交或推送。
