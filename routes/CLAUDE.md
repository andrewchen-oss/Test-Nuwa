# routes/

> L2 | 父级: /CLAUDE.md

TanStack Router file-based routing。文件路径即路由路径, 自动生成路由树。

## 成员清单

- `__root.tsx`: 根布局, 挂载全局 Provider 树 (Wagmi > QueryClient > RainbowKit > ThemeProvider > NuwaIconProvider)
- `index.tsx`: 首页, 重定向到 /login 或 /dashboard
- `login.tsx`: 登录页 (三种认证方式: Email/Wallet/Google)
- `_authenticated.tsx`: 认证守卫布局, 包裹所有需登录路由 (含 Nuwa Navbar + MobileTabBar, h-dvh flex column bento 布局, 响应式 padding p-2/md:p-4)

## 子目录

- `_authenticated/dashboard/`: 仪表盘路由 (credit + plan 展示)
- `_authenticated/profiles/`: Profile 路由 (index 列表页 + $profileId 详情页, 含风险概览 + 调查入口)
- `_authenticated/semantic-search/`: 语义搜索路由 (可折叠侧栏 w-64+统一顶栏toggle始终可见+搜索+结果+引导面板)
- `_authenticated/investigate/`: 调查终端路由 ($profileId 调查终端页, SSE 流式 + 历史重放)
- `_authenticated/face-search/`: 人脸搜索路由 (可折叠侧栏 w-72: 上传+历史, 统一顶栏toggle始终可见, 折叠时显示上传入口, 状态机驱动结果面板)
- `_authenticated/research/`: 深度研究路由 (可折叠侧栏 w-72+统一顶栏toggle始终可见+SSE流式报告, $researchId 公开可分享详情)
- `_authenticated/oracle/`: Oracle 对话路由 (可折叠侧栏 w-72+LinkedIn URL 输入空态+SSE 流式 AI 对话+工具调用指示)

[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
