# nuwa-2.0-frontend - Nuwa 2.0 平台前端

Vite + React 19 + TypeScript + TanStack Router (file-based) + TanStack Query + TanStack Table + Tailwind v4 + shadcn/ui (new-york) + Radix UI + CVA + Phosphor Icons + Geist Font + Zustand + wagmi + RainbowKit + Axios

## 目录结构

```
src/
  components/    - UI 组件 (12 子目录: ui/, auth/, dashboard/, profiles/, semantic-search/, signals/, investigate/, face-search/, research/, oracle/, bug-report/, theme-provider)
  hooks/         - 自定义 hooks (use-auth, use-credits, use-profiles, use-semantic-search, use-signals, use-investigation, use-face-search, use-research, use-oracle, use-mobile-sidebar, use-stripe, use-bug-report)
  lib/           - 工具库与配置 (api, wagmi, utils, severity-theme, icon-context)
  routes/        - TanStack Router 文件路由 (__root, index, login, _authenticated/*)
  stores/        - Zustand 状态管理 (auth-store, pricing-store)
  i18n/          - 国际化 (i18next + react-i18next, en/zh 双语, LanguageDetector)
  styles/        - Nuwa Design System CSS token 层 (tokens, reset, utilities, index 入口)
  types/         - TypeScript 类型定义 (api)
```

### components/ui/ 架构 (shadcn 基座 + Nuwa 自定义层)

```
ui/
  ├── *.tsx             - shadcn/ui 原子组件 (16 flat files: button, input, dialog, popover, select, command...)
  ├── display/          - 自定义展示组件 (3: status-dot, metric-display, progress-bar)
  ├── feedback/         - 反馈组件 (3: toast, spinner, empty-state)
  ├── layout/           - 布局组件 (4: section, container, glass-panel, card)
  ├── navigation/       - 导航组件 (6: navbar, theme-toggle, language-toggle, pagination, mobile-tab-bar, footer)
  └── composite/        - 组合组件 (6: multi-select, info-row, external-link, file-upload, sortable-header, filter-bar)
```

## 配置文件

- `vite.config.ts` - Vite 构建配置 (React + TanStack Router + Tailwind 插件)
- `tsconfig.app.json` - TypeScript 应用配置 (`@/` 路径别名指向 `src/`)
- `components.json` - shadcn/ui 配置 (new-york style, Phosphor icons, Tailwind v4)

## 架构决策

- **设计系统**: shadcn/ui 为原子交互基座 + Nuwa DS 视觉层 — OKLCH token (tokens.css `@theme inline` 桥接 shadcn 变量), Geist 可变字体, glassmorphism, Phosphor Icons (默认 weight="regular"), CSS 入口 `src/styles/index.css`
- **路由**: TanStack Router file-based routing, `src/routes/` 自动生成路由树
- **状态**: Zustand + persist 中间件管理认证态, TanStack Query 管理服务端状态 (5min staleTime)
- **主题**: ThemeProvider 基于 CSS class 切换 dark/light/system, 持久化到 localStorage
- **钱包**: EVM 通过 wagmi + RainbowKit (mainnet + BSC + Base)
- **国际化**: i18next + react-i18next + i18next-browser-languagedetector, flat key 翻译字典 (en/zh), 浏览器语言检测 + localStorage 持久化 (key: nuwa-lang), fallback 英文
- **API**: Axios 实例自动注入 Bearer token, 401 自动登出, 402 自动弹出付费弹窗 (pricing-store)
- **Provider 树**: WagmiProvider > QueryClientProvider > RainbowKitProvider > ThemeProvider > NuwaIconProvider

[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
