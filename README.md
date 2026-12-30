# GitHub AI 代码分析助手

Tampermonkey userscript，在 GitHub 仓库页面增加一个快捷菜单，链接到多个第三方仓库分析、摘要和可视化服务。

## 安装

1. 安装 Tampermonkey 或兼容 userscript 管理器。
2. 打开 `GitHub AI 代码分析助手.user.js`，把文件内容导入为新脚本。
3. 在 GitHub 仓库主页、目录页或文件页检查工具菜单。

脚本元数据保留了原有 GreasyFork 更新地址。仓库中的 `.user.js` 是可执行源文件；同目录 Markdown 是说明/历史快照，不是独立入口。

## 工作方式与隐私

脚本只在匹配的 GitHub 页面插入链接，不调用 GitHub API、不保存 token，也不申请 Tampermonkey 特权。用户点击菜单项后，浏览器会打开所选第三方服务，并将仓库 owner/name 放入目标 URL。请只对可公开访问的仓库使用这些外部服务，不要用它处理私有仓库名或内部代码。

## 开发

- 修改入口：`GitHub AI 代码分析助手.user.js`。
- 服务列表在文件顶部的 `services` 数组中维护。
- 页面路由变化和 DOM 重绘由事件监听与 MutationObserver 处理。
- 语法检查：`node --check "GitHub AI 代码分析助手.user.js"`。

脚本元数据声明 MIT，仓库附带 MIT 许可证。同步和迭代流程见项目目录中的 `公开项目仓库索引.md`。
