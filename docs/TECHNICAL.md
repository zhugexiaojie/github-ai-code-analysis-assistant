# 技术说明

## 页面匹配和路由

Userscript metadata 将运行范围限制在 `https://github.com/*/*`。`getRepository()` 从路径中提取 owner/repository，并排除 GitHub 顶层保留路由和非仓库内容页面；因此入口只应出现在仓库主页、tree 和 blob 页面。

## DOM 注入

脚本查找 GitHub 仓库操作区或 Star 按钮附近的容器，创建主入口和下拉菜单。选择器按优先级排列并保留 fallback。重复注入由固定 DOM id 防止。`turbo:load`、`pjax:end`、`popstate`、history 方法包装和 MutationObserver 用于适配 GitHub 的局部导航与页面重绘。

## 外部服务与隐私

`services` 数组只生成普通 HTTPS 链接，没有 fetch/XHR、cookie 读取、API key、token 存储或 Tampermonkey 特权。打开链接时第三方可收到 URL 中的仓库标识；部分服务可能自行读取公开仓库内容。新增服务时保持普通链接，并在 README 中说明其数据边界。

## 文件职责

- `GitHub AI 代码分析助手.user.js`：唯一执行入口和服务列表。
- `GitHub AI 代码分析助手.md`：较新的可读说明/代码快照。
- `GitHub AI 代码分析助手.legacy.md`：v2.8 旧快照，仅供历史参考。

## 验证边界

当前没有自动化浏览器测试。提交前可用 Node 做语法检查；DOM 选择器和 GitHub 导航需在测试仓库页面手动确认。不要在脚本中添加未经说明的远程请求或权限。
