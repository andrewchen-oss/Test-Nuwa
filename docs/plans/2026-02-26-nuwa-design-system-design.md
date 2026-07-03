# Nuwa Design System — 设计规范

> 基于 Cursor 设计语言，融合 Nuwa「高级黑红」品牌基因
> 极简 · 毛玻璃 · 全宽大气 · 红色如薄雾

---

## 1. 设计哲学

- **红色如薄雾**: accent 以 `0.06-0.15` 透明度存在于毛玻璃背景中，不作为大面积涂抹
- **全宽优先**: Section 全宽铺开 + Container 约束内容，卡片是例外不是常态
- **双模式同等**: Light / Dark 两套精细调教，OKLCH 色彩空间保证感知一致
- **从零构建**: Radix UI primitive + CVA，不依赖 shadcn 预设样式

---

## 2. 色彩系统 (OKLCH)

### 2.1 Light Mode

| Token | OKLCH | 用途 |
|---|---|---|
| `--nuwa-bg` | `oklch(0.97 0.003 80)` | 页面背景 (微暖白) |
| `--nuwa-bg-elevated` | `oklch(0.95 0.004 80)` | 卡片/抬升面 |
| `--nuwa-fg` | `oklch(0.15 0.005 80)` | 主文字 (温暖近黑) |
| `--nuwa-fg-muted` | `oklch(0.15 0.005 80 / 0.55)` | 二级文字 |
| `--nuwa-fg-subtle` | `oklch(0.15 0.005 80 / 0.35)` | 三级文字 |
| `--nuwa-accent` | `oklch(0.55 0.15 25)` | 红色 accent (低饱和、深沉) |
| `--nuwa-accent-muted` | `oklch(0.55 0.15 25 / 0.12)` | 红色毛玻璃背景 |
| `--nuwa-accent-subtle` | `oklch(0.55 0.15 25 / 0.06)` | 红色极淡 hover |
| `--nuwa-border` | `oklch(0.15 0.005 80 / 0.08)` | 边框 (极微) |
| `--nuwa-border-strong` | `oklch(0.15 0.005 80 / 0.15)` | 强调边框 |
| `--nuwa-glass` | `oklch(0.97 0.003 80 / 0.8)` | 毛玻璃背景 |

### 2.2 Dark Mode

| Token | OKLCH | 用途 |
|---|---|---|
| `--nuwa-bg` | `oklch(0.13 0.008 80)` | 深暖黑 |
| `--nuwa-bg-elevated` | `oklch(0.16 0.01 80)` | 抬升面 |
| `--nuwa-fg` | `oklch(0.93 0.005 80)` | 主文字 |
| `--nuwa-fg-muted` | `oklch(0.93 0.005 80 / 0.55)` | 二级 |
| `--nuwa-fg-subtle` | `oklch(0.93 0.005 80 / 0.35)` | 三级 |
| `--nuwa-accent` | `oklch(0.65 0.18 25)` | 红色 (暗模式稍亮) |
| `--nuwa-accent-muted` | `oklch(0.65 0.18 25 / 0.15)` | 红色毛玻璃 |
| `--nuwa-accent-subtle` | `oklch(0.65 0.18 25 / 0.08)` | 红色极淡 |
| `--nuwa-border` | `oklch(0.93 0.005 80 / 0.08)` | 边框 |
| `--nuwa-glass` | `oklch(0.13 0.008 80 / 0.8)` | 毛玻璃 |

### 2.3 语义色

| Token | Light | Dark |
|---|---|---|
| `--nuwa-success` | `oklch(0.60 0.15 155)` | `oklch(0.70 0.15 155)` |
| `--nuwa-warning` | `oklch(0.70 0.15 85)` | `oklch(0.75 0.15 85)` |
| `--nuwa-error` | `oklch(0.55 0.20 25)` | `oklch(0.65 0.22 25)` |
| `--nuwa-info` | `oklch(0.55 0.10 250)` | `oklch(0.65 0.12 250)` |

### 2.4 Severity 统一色板

```
none     → green  (成功/安全)
low      → blue   (低关注)
medium   → yellow (中等注意)
high     → orange (高风险)
critical → red    (严重)

每级提供: bg, bg-muted, text, border, dot 五个 token
亮色/暗色两套值，定义在 lib/severity-theme.ts
```

---

## 3. 排版系统 (Geist)

### 3.1 字体

```
Sans:  Geist Sans  — 400, 500, 600, 700
Mono:  Geist Mono  — 400, 500
```

### 3.2 Scale

| Token | Size | Line Height | Letter Spacing | 用途 |
|---|---|---|---|---|
| `--text-2xl` | 52px | 1.1 | -0.03em | Hero 标题 |
| `--text-xl` | 36px | 1.15 | -0.025em | 页面标题 |
| `--text-lg` | 26px | 1.2 | -0.02em | Section 标题 |
| `--text-md` | 20px | 1.3 | -0.01em | 子标题 |
| `--text-base` | 16px | 1.5 | 0 | 正文 |
| `--text-sm` | 14px | 1.5 | 0.005em | 辅助文本 |
| `--text-xs` | 12px | 1.5 | 0.01em | 标签/角标 |

**规律**: 越大越紧凑 (负 letter-spacing + 矮 line-height)。

### 3.3 Tailwind 工具类

```css
@utility text-display { font: 700 var(--text-2xl)/1.1 var(--font-sans); letter-spacing: -0.03em; }
@utility text-heading { font: 600 var(--text-xl)/1.15 var(--font-sans); letter-spacing: -0.025em; }
@utility text-title   { font: 600 var(--text-lg)/1.2 var(--font-sans); letter-spacing: -0.02em; }
@utility text-body    { font: 400 var(--text-base)/1.5 var(--font-sans); }
@utility text-caption  { font: 400 var(--text-xs)/1.5 var(--font-sans); letter-spacing: 0.01em; }
```

---

## 4. 间距 + 圆角 + 阴影 + 毛玻璃

### 4.1 间距 (4px 基础)

| Token | Value | 用途 |
|---|---|---|
| `--space-1` | 4px | 最小间隙 |
| `--space-2` | 8px | 紧凑间隙 |
| `--space-3` | 12px | 默认内边距 |
| `--space-4` | 16px | 标准间距 |
| `--space-6` | 24px | Section 内间距 |
| `--space-8` | 32px | 模块间距 |
| `--space-12` | 48px | 大块分隔 |
| `--space-16` | 64px | Section 间距 |
| `--space-24` | 96px | 页面级留白 |

### 4.2 容器

| Token | Value |
|---|---|
| `--container-max` | 1300px |
| `--container-narrow` | 800px |
| `--container-prose` | 65ch |

### 4.3 圆角

| Token | Value | 用途 |
|---|---|---|
| `--radius-sm` | 4px | Badge, Tag |
| `--radius-md` | 8px | Button, Input |
| `--radius-lg` | 12px | Card, Dialog |
| `--radius-xl` | 16px | 大容器 |
| `--radius-full` | 9999px | 药丸形 |

### 4.4 阴影

| Token | Value | 用途 |
|---|---|---|
| `--shadow-sm` | `0 1px 2px oklch(0 0 0 / 0.04)` | 微浮 |
| `--shadow-md` | `0 2px 8px oklch(0 0 0 / 0.06), 0 0 1px oklch(0 0 0 / 0.04)` | 卡片 |
| `--shadow-lg` | `0 8px 24px oklch(0 0 0 / 0.08), 0 0 1px oklch(0 0 0 / 0.04)` | 弹窗 |
| `--shadow-glow` | `0 0 20px var(--nuwa-accent-muted)` | 红色辉光 (极淡) |

### 4.5 毛玻璃

| Token | Value | 用途 |
|---|---|---|
| `--glass-bg` | `var(--nuwa-glass)` | 半透明底 |
| `--glass-blur` | `blur(12px)` | 标准模糊 |
| `--glass-blur-heavy` | `blur(20px)` | 导航栏强模糊 |
| `--glass-border` | `1px solid var(--nuwa-border)` | 毛玻璃边框 |
| `--glass-accent` | `var(--nuwa-accent-muted)` | 红色毛玻璃叠层 |

**实现模式**:
```css
.glass {
  background: var(--glass-bg);
  backdrop-filter: var(--glass-blur);
  border: var(--glass-border);
}
.glass-accent {
  background: color-mix(in oklch, var(--glass-bg) 90%, var(--nuwa-accent-muted));
  backdrop-filter: var(--glass-blur);
}
```

### 4.6 过渡

| Token | Value |
|---|---|
| `--duration-fast` | 0.12s |
| `--duration-normal` | 0.2s |
| `--duration-slow` | 0.3s |
| `--ease-default` | cubic-bezier(0.4, 0, 0.2, 1) |
| `--ease-spring` | cubic-bezier(0.25, 1, 0.5, 1) |

---

## 5. 组件架构

### 5.1 方案: Radix UI + CVA 从零构建

删除所有 shadcn 组件，自建完整组件库。

### 5.2 UI 组件清单 (30)

```
src/components/ui/
├── primitives/              ─ Radix 封装层
│   ├── button.tsx           ─ 6 variants × 8 sizes
│   ├── input.tsx            ─ Input + Textarea + 校验态
│   ├── select.tsx           ─ 单选下拉
│   ├── checkbox.tsx         ─ 复选框
│   ├── dialog.tsx           ─ 毛玻璃 overlay
│   ├── popover.tsx          ─ 毛玻璃浮层
│   ├── dropdown-menu.tsx    ─ 下拉菜单
│   ├── tooltip.tsx          ─ 提示
│   ├── command.tsx          ─ cmdk 命令面板
│   ├── scroll-area.tsx      ─ 滚动条
│   ├── collapsible.tsx      ─ 折叠
│   └── separator.tsx        ─ 分隔线
│
├── display/                 ─ 展示型
│   ├── badge.tsx            ─ status/tag/accent/severity
│   ├── table.tsx            ─ 全宽 Table
│   ├── avatar.tsx           ─ 图片 + fallback
│   ├── skeleton.tsx         ─ 骨架屏
│   ├── status-dot.tsx       ─ 风险/状态彩点
│   ├── metric-display.tsx   ─ 大数字 + 标签
│   └── progress-bar.tsx     ─ 进度条
│
├── feedback/                ─ 反馈型
│   ├── toast.tsx            ─ sonner 适配
│   ├── spinner.tsx          ─ 加载旋转
│   └── empty-state.tsx      ─ 空数据占位
│
├── layout/                  ─ 布局型
│   ├── section.tsx          ─ 全宽 Section
│   ├── container.tsx        ─ 居中约束
│   ├── glass-panel.tsx      ─ 毛玻璃面板
│   └── card.tsx             ─ 卡片 (非默认布局)
│
├── navigation/              ─ 导航型
│   ├── navbar.tsx           ─ 毛玻璃顶栏
│   ├── theme-toggle.tsx     ─ 主题切换
│   └── pagination.tsx       ─ 分页
│
└── composite/               ─ 组合型
    ├── multi-select.tsx     ─ Popover + Command + Checkbox
    ├── info-row.tsx         ─ Icon + 文本行
    ├── external-link.tsx    ─ 外链
    ├── file-upload.tsx      ─ 文件上传
    ├── sortable-header.tsx  ─ 表格排序
    └── filter-bar.tsx       ─ 筛选条件容器
```

### 5.3 业务组件 (20)

```
src/components/
├── auth/                    ─ 登录 (3: email, google, wallet)
├── dashboard/               ─ 仪表盘 (2: credit-display, plan-card)
├── profiles/                ─ 联系人 (5: table, detail, filters, csv-import, org-card)
├── discover/                ─ 搜索 (2: results-table, import-dialog)
├── signals/                 ─ 信号 (2: signal-card, signal-summary)
└── investigate/             ─ 调查 (4: terminal, line, phase-header, risk-summary)
```

### 5.4 Button 设计

```
primary     → bg: nuwa-fg, text: nuwa-bg (黑底白字 / 白底黑字)
secondary   → bg: nuwa-bg-elevated, border: nuwa-border
ghost       → bg: transparent, hover: nuwa-accent-subtle
destructive → bg: nuwa-error/10%, text: nuwa-error
所有 hover 态带 0.12s transition
```

### 5.5 Dialog 设计

```
overlay  → bg: oklch(0 0 0 / 0.5) + backdrop-filter: blur(8px)
content  → bg: nuwa-bg-elevated, border: nuwa-border, radius-lg, shadow-lg
进入动画 → opacity 0→1, scale 0.97→1, translateY 4px→0 (0.2s ease-spring)
```

---

## 6. 图标体系

### 6.1 库: `@phosphor-icons/react`

### 6.2 全局默认

```tsx
<IconContext.Provider value={{ size: 20, weight: "light", color: "currentColor" }}>
```

### 6.3 Weight 规范

| Weight | 场景 |
|---|---|
| `thin` | 装饰性大图标 (空状态, 背景) |
| `light` | **默认**, 导航/正文/常规 UI |
| `regular` | 需要稍强调的图标 |
| `bold` | 强调状态 (active tab, 重要操作) |
| `fill` | 选中/激活态 (收藏, 已选) |
| `duotone` | 品牌特色区域 (红色 accent 双色调) |

### 6.4 Lucide → Phosphor 映射

| 旧 (Lucide) | 新 (Phosphor) |
|---|---|
| Compass | CompassIcon |
| Users | UsersIcon |
| LayoutDashboard | SquaresFourIcon |
| LogOut | SignOutIcon |
| Sun/Moon | SunIcon/MoonIcon |
| Search | MagnifyingGlassIcon |
| Upload/Download | UploadSimpleIcon/DownloadSimpleIcon |
| ChevronLeft/Right/Down | CaretLeft/Right/DownIcon |
| ArrowUpDown | ArrowsDownUpIcon |
| Check/X | CheckIcon/XIcon |
| Coins | CoinIcon |
| Crown | CrownIcon |
| ScanSearch | DetectiveIcon |
| Sparkles | SparkleIcon |
| SlidersHorizontal | SlidersIcon |
| Building2 | BuildingsIcon |
| Globe | GlobeIcon |
| Linkedin/Twitter/Github | LinkedinLogoIcon/XLogoIcon/GithubLogoIcon |
| Mail/Phone | EnvelopeIcon/PhoneIcon |
| MapPin | MapPinIcon |
| Clock | ClockIcon |
| Briefcase | BriefcaseIcon |
| GraduationCap | GraduationCapIcon |
| DollarSign | CurrencyDollarIcon |
| Calendar | CalendarIcon |
| Cpu | CpuIcon |
| Zap | LightningIcon |
| UserCheck | UserCheckIcon |
| Loader2 | SpinnerGapIcon |

---

## 7. 动效 + 交互规范

### 7.1 过渡

| 场景 | Duration | Easing | 属性 |
|---|---|---|---|
| Hover 色变 | 0.12s | ease-default | color, background, border-color, opacity |
| 弹窗进出 | 0.2s | ease-spring | opacity, transform (scale 0.97→1) |
| 折叠展开 | 0.25s | ease-default | height, opacity |
| 页面切换 | 0.15s | ease-default | opacity |
| 毛玻璃浮现 | 0.2s | ease-spring | opacity, backdrop-filter |

### 7.2 交互态

| 状态 | 表现 |
|---|---|
| Hover | bg 透明度 +5%, cursor: pointer |
| Active/Press | scale(0.98) + bg 透明度再 +5% |
| Focus-visible | 2px ring + ring-offset-2 + ring-color: nuwa-accent-muted |
| Disabled | opacity: 0.4 + pointer-events: none |
| Loading | SpinnerGap 旋转 + 内容 opacity: 0.6 |

### 7.3 毛玻璃动效

```
Navbar 滚动态:
  scrollY === 0  → bg: transparent, no blur, no border
  scrollY > 0    → bg: glass-bg, blur: glass-blur-heavy, border-bottom: glass-border
  过渡: 0.2s ease-default

Dialog 进入:
  overlay  → opacity 0→1, blur 0→8px (0.2s)
  content  → opacity 0→1, scale 0.97→1, translateY 4px→0 (0.2s ease-spring)
```

### 7.4 终端专属

```
打字光标: width 8px, height 1.2em, bg nuwa-accent, blink 1s step-end infinite
行流入: opacity 0→1, translateY 2px→0 (0.1s)
阶段分隔: 线条 scaleX 0→1 (0.3s ease-spring)
```

---

## 8. 文件结构

```
src/
├── styles/
│   ├── tokens.css           ─ 所有 CSS 变量
│   ├── reset.css            ─ 基础 reset + Geist 字体
│   ├── utilities.css        ─ @utility 工具类
│   └── index.css            ─ 入口 (@import + tailwindcss)
│
├── components/ui/           ─ 30 个 UI 组件 (如 5.2 所列)
├── components/{feature}/    ─ 20 个业务组件 (如 5.3 所列)
├── components/theme-provider.tsx
│
├── lib/
│   ├── utils.ts             ─ cn() + 工具
│   ├── severity-theme.ts    ─ 统一 severity 色板
│   └── icon-context.tsx     ─ Phosphor IconContext 封装
│
└── hooks/                   ─ 不变
```

---

## 9. 迁移计划 (5 Phase)

### Phase 1: 基础层
- 创建 `styles/` 四文件 (tokens + reset + utilities + index)
- 安装 `geist` + `@phosphor-icons/react`
- 删除 `lucide-react`
- 创建 `lib/severity-theme.ts` + `lib/icon-context.tsx`
- 验证: 页面正常渲染

### Phase 2: UI 基础组件
- 从零构建 30 个 `ui/` 组件
- 删除旧 `src/components/ui/` 全部文件
- Radix primitive + CVA + 新 token + Phosphor icon
- 验证: 每个组件独立可用

### Phase 3: 布局 + 导航
- Section, Container, GlassPanel, Card
- Navbar (毛玻璃 + 滚动态), ThemeToggle, Pagination
- 验证: 导航栏毛玻璃效果, 主题切换

### Phase 4: 业务组件迁移
- auth/ → 新 Button, Input
- dashboard/ → MetricDisplay, PlanCard 重写
- profiles/ → 全宽布局, ProfileTable 适配
- discover/ → SearchResultsTable + ImportDialog
- signals/ → 统一 severity-theme
- investigate/ → nuwa-accent 替代 hardcode 颜色
- 验证: 所有页面功能正常

### Phase 5: 清理 + 文档
- 删除未使用旧依赖
- 删除 `components.json`
- 全量 CLAUDE.md 更新
- 验证: build 零 warning, 全页面走查

---

## 10. 依赖变更

```diff
# 删除
- lucide-react

# 新增
+ @phosphor-icons/react
+ geist

# 保留
  @radix-ui/react-dialog
  @radix-ui/react-dropdown-menu
  @radix-ui/react-select
  @radix-ui/react-tooltip
  @radix-ui/react-popover
  @radix-ui/react-checkbox
  @radix-ui/react-scroll-area
  @radix-ui/react-collapsible
  class-variance-authority
  cmdk
  sonner
  @tanstack/react-table
  @tanstack/react-router
  @tanstack/react-query
```
