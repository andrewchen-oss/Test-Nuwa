# Nuwa Design System Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Replace the entire shadcn-based design system with a custom Nuwa DS built on Radix UI + CVA, featuring OKLCH color tokens, Geist typography, Phosphor icons, and glassmorphism effects.

**Architecture:** Token-layer CSS variables drive all visuals. 30 UI components built from Radix primitives + CVA. 20 business components migrated to consume new UI layer. Phosphor icons replace Lucide. Geist fonts replace system stack.

**Tech Stack:** Tailwind v4 (CSS-first config), Radix UI (`radix-ui` monorepo), CVA, `@phosphor-icons/react`, `geist` font package, OKLCH color space, `cmdk`, `sonner`

**Design Spec:** `docs/plans/2026-02-26-nuwa-design-system-design.md`

---

## Phase 1: Foundation (Tokens + Fonts + Icons)

### Task 1: Install new dependencies

**Files:**
- Modify: `package.json`

**Step 1: Install new packages**

Run:
```bash
npm install @phosphor-icons/react geist
```

**Step 2: Verify installation**

Run: `npm ls @phosphor-icons/react geist`
Expected: Both packages listed without errors

**Step 3: Commit**

```bash
git add package.json package-lock.json
git commit -m "feat(ds): install phosphor-icons and geist font"
```

---

### Task 2: Create CSS token layer

**Files:**
- Create: `src/styles/tokens.css`
- Create: `src/styles/reset.css`
- Create: `src/styles/utilities.css`
- Create: `src/styles/index.css`
- Delete: `src/index.css` (replaced by `src/styles/index.css`)
- Modify: `src/main.tsx` (update import path)

**Step 1: Create `src/styles/tokens.css`**

```css
/* ── Nuwa Design System Tokens ──────────────────────────────────────────────
 * [OUTPUT]: 全局 CSS 变量 (颜色/字体/间距/圆角/阴影/毛玻璃/动效)
 * [POS]: styles 的核心 token 层, 被 index.css 导入
 * [PROTOCOL]: 变更时更新此头部, 然后检查 CLAUDE.md
 */

@custom-variant dark (&:is(.dark *));

@theme inline {
  /* ── 字体 ──────────────────────────────────────────────────────────── */
  --font-sans: "Geist", ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
  --font-mono: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;

  /* ── 字号 ──────────────────────────────────────────────────────────── */
  --text-2xl: 3.25rem;
  --text-xl: 2.25rem;
  --text-lg: 1.625rem;
  --text-md: 1.25rem;
  --text-base: 1rem;
  --text-sm: 0.875rem;
  --text-xs: 0.75rem;

  /* ── 圆角 ──────────────────────────────────────────────────────────── */
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-xl: 16px;
  --radius-full: 9999px;

  /* ── 阴影 ──────────────────────────────────────────────────────────── */
  --shadow-sm: 0 1px 2px oklch(0 0 0 / 0.04);
  --shadow-md: 0 2px 8px oklch(0 0 0 / 0.06), 0 0 1px oklch(0 0 0 / 0.04);
  --shadow-lg: 0 8px 24px oklch(0 0 0 / 0.08), 0 0 1px oklch(0 0 0 / 0.04);

  /* ── 动效 ──────────────────────────────────────────────────────────── */
  --duration-fast: 0.12s;
  --duration-normal: 0.2s;
  --duration-slow: 0.3s;
  --ease-default: cubic-bezier(0.4, 0, 0.2, 1);
  --ease-spring: cubic-bezier(0.25, 1, 0.5, 1);

  /* ── 容器 ──────────────────────────────────────────────────────────── */
  --container-max: 1300px;
  --container-narrow: 800px;

  /* ── Tailwind 色彩映射 (供 bg-background 等原子类使用) ────────────── */
  --color-background: var(--nuwa-bg);
  --color-foreground: var(--nuwa-fg);
  --color-muted: var(--nuwa-fg-subtle);
  --color-muted-foreground: var(--nuwa-fg-muted);
  --color-accent: var(--nuwa-accent);
  --color-accent-foreground: var(--nuwa-bg);
  --color-destructive: var(--nuwa-error);
  --color-border: var(--nuwa-border);
  --color-input: var(--nuwa-border);
  --color-ring: var(--nuwa-accent-muted);
  --color-primary: var(--nuwa-fg);
  --color-primary-foreground: var(--nuwa-bg);
  --color-secondary: var(--nuwa-bg-elevated);
  --color-secondary-foreground: var(--nuwa-fg);
  --color-card: var(--nuwa-bg-elevated);
  --color-card-foreground: var(--nuwa-fg);
  --color-popover: var(--nuwa-bg-elevated);
  --color-popover-foreground: var(--nuwa-fg);
}

/* ── Light Mode ──────────────────────────────────────────────────────── */
:root {
  --nuwa-bg: oklch(0.97 0.003 80);
  --nuwa-bg-elevated: oklch(0.95 0.004 80);
  --nuwa-fg: oklch(0.15 0.005 80);
  --nuwa-fg-muted: oklch(0.15 0.005 80 / 0.55);
  --nuwa-fg-subtle: oklch(0.15 0.005 80 / 0.35);
  --nuwa-accent: oklch(0.55 0.15 25);
  --nuwa-accent-muted: oklch(0.55 0.15 25 / 0.12);
  --nuwa-accent-subtle: oklch(0.55 0.15 25 / 0.06);
  --nuwa-border: oklch(0.15 0.005 80 / 0.08);
  --nuwa-border-strong: oklch(0.15 0.005 80 / 0.15);
  --nuwa-glass: oklch(0.97 0.003 80 / 0.8);
  --nuwa-success: oklch(0.60 0.15 155);
  --nuwa-warning: oklch(0.70 0.15 85);
  --nuwa-error: oklch(0.55 0.20 25);
  --nuwa-info: oklch(0.55 0.10 250);
  --shadow-glow: 0 0 20px oklch(0.55 0.15 25 / 0.12);
}

/* ── Dark Mode ───────────────────────────────────────────────────────── */
.dark {
  --nuwa-bg: oklch(0.13 0.008 80);
  --nuwa-bg-elevated: oklch(0.16 0.01 80);
  --nuwa-fg: oklch(0.93 0.005 80);
  --nuwa-fg-muted: oklch(0.93 0.005 80 / 0.55);
  --nuwa-fg-subtle: oklch(0.93 0.005 80 / 0.35);
  --nuwa-accent: oklch(0.65 0.18 25);
  --nuwa-accent-muted: oklch(0.65 0.18 25 / 0.15);
  --nuwa-accent-subtle: oklch(0.65 0.18 25 / 0.08);
  --nuwa-border: oklch(0.93 0.005 80 / 0.08);
  --nuwa-border-strong: oklch(0.93 0.005 80 / 0.15);
  --nuwa-glass: oklch(0.13 0.008 80 / 0.8);
  --nuwa-success: oklch(0.70 0.15 155);
  --nuwa-warning: oklch(0.75 0.15 85);
  --nuwa-error: oklch(0.65 0.22 25);
  --nuwa-info: oklch(0.65 0.12 250);
  --shadow-glow: 0 0 20px oklch(0.65 0.18 25 / 0.15);
}
```

**Step 2: Create `src/styles/reset.css`**

```css
/* ── Reset + Geist Font Loading ─────────────────────────────────────────────
 * [OUTPUT]: 基础 reset 规则 + 字体加载
 * [POS]: styles 的 reset 层, 被 index.css 导入
 * [PROTOCOL]: 变更时更新此头部, 然后检查 CLAUDE.md
 */

@import "geist/font/sans.css";
@import "geist/font/mono.css";

@layer base {
  * {
    border-color: var(--nuwa-border);
    outline-color: var(--nuwa-accent-muted);
  }
  body {
    background-color: var(--nuwa-bg);
    color: var(--nuwa-fg);
    font-family: var(--font-sans);
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }
}
```

**Step 3: Create `src/styles/utilities.css`**

```css
/* ── Nuwa Tailwind Utilities ────────────────────────────────────────────────
 * [OUTPUT]: @utility 工具类 (排版/毛玻璃)
 * [POS]: styles 的工具类层, 被 index.css 导入
 * [PROTOCOL]: 变更时更新此头部, 然后检查 CLAUDE.md
 */

/* ── 排版工具类 ──────────────────────────────────────────────────────── */
@utility text-display {
  font-size: var(--text-2xl);
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: -0.03em;
}

@utility text-heading {
  font-size: var(--text-xl);
  font-weight: 600;
  line-height: 1.15;
  letter-spacing: -0.025em;
}

@utility text-title {
  font-size: var(--text-lg);
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: -0.02em;
}

@utility text-subtitle {
  font-size: var(--text-md);
  font-weight: 500;
  line-height: 1.3;
  letter-spacing: -0.01em;
}

@utility text-body {
  font-size: var(--text-base);
  font-weight: 400;
  line-height: 1.5;
}

@utility text-label {
  font-size: var(--text-sm);
  font-weight: 500;
  line-height: 1.5;
  letter-spacing: 0.005em;
}

@utility text-caption {
  font-size: var(--text-xs);
  font-weight: 400;
  line-height: 1.5;
  letter-spacing: 0.01em;
}

/* ── 毛玻璃工具类 ────────────────────────────────────────────────────── */
@utility glass {
  background: var(--nuwa-glass);
  backdrop-filter: blur(12px);
  border: 1px solid var(--nuwa-border);
}

@utility glass-heavy {
  background: var(--nuwa-glass);
  backdrop-filter: blur(20px);
  border: 1px solid var(--nuwa-border);
}

@utility glass-accent {
  background: color-mix(in oklch, var(--nuwa-glass) 90%, var(--nuwa-accent-muted));
  backdrop-filter: blur(12px);
  border: 1px solid var(--nuwa-border);
}
```

**Step 4: Create `src/styles/index.css`**

```css
/* ── Nuwa Design System Entry ───────────────────────────────────────────────
 * [OUTPUT]: CSS 入口, 聚合 reset + tokens + utilities + Tailwind
 * [POS]: styles 的入口文件, 被 main.tsx 导入
 * [PROTOCOL]: 变更时更新此头部, 然后检查 CLAUDE.md
 */

@import "tailwindcss";
@import "./reset.css";
@import "./tokens.css";
@import "./utilities.css";
```

**Step 5: Update `src/main.tsx` import**

Change line 5:
```diff
- import "./index.css";
+ import "./styles/index.css";
```

**Step 6: Delete old CSS**

Delete: `src/index.css`

**Step 7: Verify build**

Run: `npm run build`
Expected: Build succeeds (components will have broken styles — that's expected, we're replacing everything)

**Step 8: Commit**

```bash
git add src/styles/ src/main.tsx
git rm src/index.css
git commit -m "feat(ds): replace shadcn tokens with Nuwa OKLCH token system"
```

---

### Task 3: Create severity theme + icon context

**Files:**
- Create: `src/lib/severity-theme.ts`
- Create: `src/lib/icon-context.tsx`

**Step 1: Create `src/lib/severity-theme.ts`**

```typescript
/**
 * [INPUT]: 无外部依赖
 * [OUTPUT]: 对外提供 SEVERITY_THEME 常量, SeverityLevel 类型
 * [POS]: lib 的统一 severity 色板, 被 signals/ + investigate/ + profiles/ 消费
 * [PROTOCOL]: 变更时更新此头部, 然后检查 CLAUDE.md
 */

export type SeverityLevel = "none" | "low" | "medium" | "high" | "critical";

interface SeverityTokens {
  bg: string;
  bgMuted: string;
  text: string;
  border: string;
  dot: string;
  label: string;
}

export const SEVERITY_THEME: Record<SeverityLevel, SeverityTokens> = {
  none: {
    bg: "bg-emerald-500/20",
    bgMuted: "bg-emerald-500/8",
    text: "text-emerald-600 dark:text-emerald-400",
    border: "border-emerald-500/30",
    dot: "bg-emerald-500",
    label: "无异常",
  },
  low: {
    bg: "bg-blue-500/20",
    bgMuted: "bg-blue-500/8",
    text: "text-blue-600 dark:text-blue-400",
    border: "border-blue-500/30",
    dot: "bg-blue-500",
    label: "低风险",
  },
  medium: {
    bg: "bg-yellow-500/20",
    bgMuted: "bg-yellow-500/8",
    text: "text-yellow-600 dark:text-yellow-400",
    border: "border-yellow-500/30",
    dot: "bg-yellow-500",
    label: "中风险",
  },
  high: {
    bg: "bg-orange-500/20",
    bgMuted: "bg-orange-500/8",
    text: "text-orange-600 dark:text-orange-400",
    border: "border-orange-500/30",
    dot: "bg-orange-500",
    label: "高风险",
  },
  critical: {
    bg: "bg-red-500/20",
    bgMuted: "bg-red-500/8",
    text: "text-red-600 dark:text-red-400",
    border: "border-red-500/30",
    dot: "bg-red-500",
    label: "严重",
  },
};
```

**Step 2: Create `src/lib/icon-context.tsx`**

```tsx
/**
 * [INPUT]: 依赖 @phosphor-icons/react 的 IconContext
 * [OUTPUT]: 对外提供 NuwaIconProvider 组件
 * [POS]: lib 的 Phosphor 全局默认封装, 被 __root.tsx 消费
 * [PROTOCOL]: 变更时更新此头部, 然后检查 CLAUDE.md
 */

import { IconContext } from "@phosphor-icons/react";

export function NuwaIconProvider({ children }: { children: React.ReactNode }) {
  return (
    <IconContext.Provider value={{ size: 20, weight: "light", color: "currentColor" }}>
      {children}
    </IconContext.Provider>
  );
}
```

**Step 3: Commit**

```bash
git add src/lib/severity-theme.ts src/lib/icon-context.tsx
git commit -m "feat(ds): add severity theme constants and Phosphor icon provider"
```

---

## Phase 2: UI Primitives (Radix + CVA)

> For each component below: delete the old shadcn version, create the new one in its subdirectory.
> Every component follows the pattern: Radix primitive (where applicable) + CVA variants + Nuwa tokens + Phosphor icons.
> Import path changes from `@/components/ui/button` to `@/components/ui/primitives/button` etc.

### Task 4: Delete old shadcn UI components + create directory structure

**Files:**
- Delete: All 16 files in `src/components/ui/`
- Create: Directory structure for new UI components

**Step 1: Remove all old shadcn components**

```bash
rm -rf src/components/ui/
mkdir -p src/components/ui/{primitives,display,feedback,layout,navigation,composite}
```

**Step 2: Commit the deletion**

```bash
git add -A src/components/ui/
git commit -m "refactor(ds): remove all shadcn components for Nuwa DS rebuild"
```

---

### Task 5: Build primitives — Button + Input + Separator

**Files:**
- Create: `src/components/ui/primitives/button.tsx`
- Create: `src/components/ui/primitives/input.tsx`
- Create: `src/components/ui/primitives/separator.tsx`

**Step 1: Create Button**

Build Button with CVA. 6 variants: `primary`, `secondary`, `ghost`, `outline`, `destructive`, `link`. 8 sizes: `xs`, `sm`, `default`, `lg`, `icon`, `icon-xs`, `icon-sm`, `icon-lg`. Use `Slot.Root` from `radix-ui` for `asChild`. Use Nuwa tokens for all colors. Include `data-slot="button"` for CSS targeting. Transition: `transition-all duration-[--duration-fast]`.

Primary: `bg-[--nuwa-fg] text-[--nuwa-bg]` (inverts per theme).
Secondary: `bg-[--nuwa-bg-elevated] border border-[--nuwa-border]`.
Ghost: `bg-transparent hover:bg-[--nuwa-accent-subtle]`.
Destructive: `bg-[--nuwa-error]/10 text-[--nuwa-error]`.
Focus: `focus-visible:ring-2 focus-visible:ring-[--nuwa-accent-muted] focus-visible:ring-offset-2`.
Disabled: `disabled:opacity-40 disabled:pointer-events-none`.
Active: `active:scale-[0.98]`.

Export both `Button` component and `buttonVariants` for external use.

**Step 2: Create Input**

Build Input as a plain `<input>` wrapper (no Radix needed). Apply: `rounded-[--radius-md] border border-[--nuwa-border] bg-transparent px-3 py-2 text-sm transition-colors duration-[--duration-fast] placeholder:text-[--nuwa-fg-subtle] focus-visible:ring-2 focus-visible:ring-[--nuwa-accent-muted] focus-visible:ring-offset-2 disabled:opacity-40`. Also export `Textarea` with same styling but as `<textarea>`.

**Step 3: Create Separator**

Simple `<div>` with `bg-[--nuwa-border]`. Horizontal: `h-px w-full`. Vertical: `w-px h-full`. Use `data-orientation` prop.

**Step 4: Commit**

```bash
git add src/components/ui/primitives/
git commit -m "feat(ds): add Button, Input, Separator primitives"
```

---

### Task 6: Build primitives — Dialog + Popover + Tooltip

**Files:**
- Create: `src/components/ui/primitives/dialog.tsx`
- Create: `src/components/ui/primitives/popover.tsx`
- Create: `src/components/ui/primitives/tooltip.tsx`

**Step 1: Create Dialog**

Use `Dialog` from `radix-ui`. Export: `Dialog`, `DialogTrigger`, `DialogContent`, `DialogHeader`, `DialogFooter`, `DialogTitle`, `DialogDescription`, `DialogClose`.

Overlay: `fixed inset-0 bg-black/50 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0`.

Content: `fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-[--nuwa-bg-elevated] border border-[--nuwa-border] rounded-[--radius-lg] shadow-[--shadow-lg] p-6 w-full max-w-lg data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:zoom-in-[0.97] data-[state=closed]:zoom-out-[0.97] data-[state=open]:slide-in-from-bottom-1`.

Close button: top-right, use `XIcon` from Phosphor.

**Step 2: Create Popover**

Use `Popover` from `radix-ui`. Export: `Popover`, `PopoverTrigger`, `PopoverContent`, `PopoverAnchor`.

Content: `glass rounded-[--radius-lg] shadow-[--shadow-lg] p-4 outline-none` with same animate-in/out pattern.

**Step 3: Create Tooltip**

Use `Tooltip` from `radix-ui`. Export: `TooltipProvider`, `Tooltip`, `TooltipTrigger`, `TooltipContent`.

Content: `bg-[--nuwa-fg] text-[--nuwa-bg] text-xs rounded-[--radius-sm] px-2 py-1 shadow-[--shadow-sm]` with fade animation.

**Step 4: Commit**

```bash
git add src/components/ui/primitives/
git commit -m "feat(ds): add Dialog, Popover, Tooltip with glassmorphism"
```

---

### Task 7: Build primitives — Select + Checkbox + DropdownMenu

**Files:**
- Create: `src/components/ui/primitives/select.tsx`
- Create: `src/components/ui/primitives/checkbox.tsx`
- Create: `src/components/ui/primitives/dropdown-menu.tsx`

**Step 1: Create Select**

Use `Select` from `radix-ui`. Export full composite: `Select`, `SelectTrigger`, `SelectContent`, `SelectItem`, `SelectGroup`, `SelectLabel`, `SelectSeparator`, `SelectValue`.

Trigger: styled like Input (same border/radius/transition). Content: `glass rounded-[--radius-lg] shadow-[--shadow-lg]`. Item: `hover:bg-[--nuwa-accent-subtle]` with `CheckIcon` from Phosphor for selected state.

**Step 2: Create Checkbox**

Use `Checkbox` from `radix-ui`. Root: `size-4 rounded-[--radius-sm] border border-[--nuwa-border-strong] transition-colors duration-[--duration-fast] data-[state=checked]:bg-[--nuwa-fg] data-[state=checked]:text-[--nuwa-bg]`. Indicator: `CheckIcon` from Phosphor.

**Step 3: Create DropdownMenu**

Use `DropdownMenu` from `radix-ui`. Export full composite including `Item`, `CheckboxItem`, `RadioItem`, `Sub`, `SubTrigger`, `SubContent`, `Separator`, `Label`, `Shortcut`.

Content: `glass rounded-[--radius-lg] shadow-[--shadow-lg] p-1`. Item: `rounded-[--radius-sm] px-2 py-1.5 text-sm cursor-pointer transition-colors duration-[--duration-fast] hover:bg-[--nuwa-accent-subtle] focus:bg-[--nuwa-accent-subtle]`.

**Step 4: Commit**

```bash
git add src/components/ui/primitives/
git commit -m "feat(ds): add Select, Checkbox, DropdownMenu primitives"
```

---

### Task 8: Build primitives — Command + ScrollArea + Collapsible

**Files:**
- Create: `src/components/ui/primitives/command.tsx`
- Create: `src/components/ui/primitives/scroll-area.tsx`
- Create: `src/components/ui/primitives/collapsible.tsx`

**Step 1: Create Command**

Wrap `cmdk` library. Export: `Command`, `CommandDialog` (wraps in Dialog), `CommandInput`, `CommandList`, `CommandEmpty`, `CommandGroup`, `CommandItem`, `CommandSeparator`.

Input: styled with Nuwa tokens, `MagnifyingGlassIcon` prefix. Item: `hover:bg-[--nuwa-accent-subtle]`. CommandDialog: uses our new Dialog component.

**Step 2: Create ScrollArea**

Use `ScrollArea` from `radix-ui`. Export: `ScrollArea`, `ScrollBar`. Scrollbar thumb: `bg-[--nuwa-border-strong] rounded-full`. Track: transparent.

**Step 3: Create Collapsible**

Use `Collapsible` from `radix-ui`. Simple re-export with `data-slot` attributes. Content: `overflow-hidden transition-all duration-[--duration-normal]`.

**Step 4: Commit**

```bash
git add src/components/ui/primitives/
git commit -m "feat(ds): add Command, ScrollArea, Collapsible primitives"
```

---

### Task 9: Build display components — Badge + Table + Avatar

**Files:**
- Create: `src/components/ui/display/badge.tsx`
- Create: `src/components/ui/display/table.tsx`
- Create: `src/components/ui/display/avatar.tsx`

**Step 1: Create Badge**

CVA with 4 variants: `default` (bg-[--nuwa-fg] text-[--nuwa-bg]), `secondary` (bg-[--nuwa-bg-elevated] border), `outline` (border only), `severity` (takes severity prop, uses SEVERITY_THEME).

Base: `inline-flex items-center rounded-[--radius-full] px-2 py-0.5 text-xs font-medium transition-colors`.

**Step 2: Create Table**

Export composite: `Table`, `TableHeader`, `TableBody`, `TableFooter`, `TableHead`, `TableRow`, `TableCell`, `TableCaption`.

Table: `w-full text-sm`. Head: `sticky top-0 z-10 bg-[--nuwa-bg] font-medium text-[--nuwa-fg-muted]`. Row: `border-b border-[--nuwa-border] transition-colors hover:bg-[--nuwa-accent-subtle]`. Cell: `p-3 text-left`.

**Step 3: Create Avatar**

Plain component (no Radix needed). `<img>` with `<span>` fallback showing initials. Rounded-full, `size` prop (sm=24, md=32, lg=40). Fallback: `bg-[--nuwa-bg-elevated] text-[--nuwa-fg-muted] font-medium`.

**Step 4: Commit**

```bash
git add src/components/ui/display/
git commit -m "feat(ds): add Badge, Table, Avatar display components"
```

---

### Task 10: Build display components — Skeleton + StatusDot + MetricDisplay + ProgressBar

**Files:**
- Create: `src/components/ui/display/skeleton.tsx`
- Create: `src/components/ui/display/status-dot.tsx`
- Create: `src/components/ui/display/metric-display.tsx`
- Create: `src/components/ui/display/progress-bar.tsx`

**Step 1: Create Skeleton**

Animated placeholder. `bg-[--nuwa-border] animate-pulse rounded-[--radius-md]`. Accept `className` for size customization.

**Step 2: Create StatusDot**

Takes `severity: SeverityLevel` prop. Renders `<span>` with `size-2.5 rounded-full` + color from `SEVERITY_THEME[severity].dot`. Optional `pulse` prop adds `animate-pulse`.

**Step 3: Create MetricDisplay**

Props: `label`, `value`, `icon` (Phosphor Icon component). Layout: icon top-right, label `text-caption text-[--nuwa-fg-muted]`, value `text-heading`. Replaces dashboard's card pattern.

**Step 4: Create ProgressBar**

Props: `value` (0-100), `max`, `variant` (default/accent). Track: `h-2 rounded-full bg-[--nuwa-border]`. Fill: `h-full rounded-full bg-[--nuwa-fg] transition-all duration-[--duration-normal]`. Accent variant: `bg-[--nuwa-accent]`.

**Step 5: Commit**

```bash
git add src/components/ui/display/
git commit -m "feat(ds): add Skeleton, StatusDot, MetricDisplay, ProgressBar"
```

---

### Task 11: Build feedback components — Toast + Spinner + EmptyState

**Files:**
- Create: `src/components/ui/feedback/toast.tsx`
- Create: `src/components/ui/feedback/spinner.tsx`
- Create: `src/components/ui/feedback/empty-state.tsx`

**Step 1: Create Toast**

Wrap `sonner`'s `<Toaster>`. Apply Nuwa theme colors and Geist font. Map sonner's theme to our dark/light via `useTheme()`.

**Step 2: Create Spinner**

Uses `SpinnerGapIcon` from Phosphor with `animate-spin`. Props: `size` (sm=16, md=20, lg=24). Color: `text-[--nuwa-fg-muted]`.

**Step 3: Create EmptyState**

Props: `icon` (Phosphor Icon), `title`, `description`, `action` (ReactNode for optional button). Layout: centered flex-col, icon `size-12 text-[--nuwa-fg-subtle]` weight `thin`, title `text-title`, description `text-body text-[--nuwa-fg-muted]`.

**Step 4: Commit**

```bash
git add src/components/ui/feedback/
git commit -m "feat(ds): add Toast, Spinner, EmptyState feedback components"
```

---

### Task 12: Build layout components — Section + Container + GlassPanel + Card

**Files:**
- Create: `src/components/ui/layout/section.tsx`
- Create: `src/components/ui/layout/container.tsx`
- Create: `src/components/ui/layout/glass-panel.tsx`
- Create: `src/components/ui/layout/card.tsx`

**Step 1: Create Section**

Full-width wrapper. Props: `spacing` (sm=py-8, md=py-16, lg=py-24). Default: `w-full`. This is the primary layout primitive — replaces Card-centric layouts.

**Step 2: Create Container**

Centered content constraint. Props: `size` (max=1300px, narrow=800px, prose=65ch). Base: `mx-auto w-full px-4 sm:px-6 lg:px-8`.

**Step 3: Create GlassPanel**

CVA variants: `plain` (glass utility), `accent` (glass-accent utility), `heavy` (glass-heavy utility). Base: `rounded-[--radius-lg] p-4`.

**Step 4: Create Card**

Lightweight card for when cards ARE needed. `bg-[--nuwa-bg-elevated] border border-[--nuwa-border] rounded-[--radius-lg] shadow-[--shadow-sm]`. Export composite: `Card`, `CardHeader`, `CardContent`, `CardFooter`, `CardTitle`, `CardDescription`.

**Step 5: Commit**

```bash
git add src/components/ui/layout/
git commit -m "feat(ds): add Section, Container, GlassPanel, Card layout components"
```

---

### Task 13: Build navigation components — Navbar + ThemeToggle + Pagination

**Files:**
- Create: `src/components/ui/navigation/navbar.tsx`
- Create: `src/components/ui/navigation/theme-toggle.tsx`
- Create: `src/components/ui/navigation/pagination.tsx`

**Step 1: Create Navbar**

Glassmorphism navbar. Fixed top, full width. Uses `useScrolled()` hook (inline or separate): `scrollY > 0` triggers glass effect. Contains: logo area (left), nav links (center), actions (right). Links use Phosphor icons with `weight="light"`, active link gets `weight="bold"`.

Idle state: `bg-transparent`.
Scrolled state: `glass-heavy border-b border-[--nuwa-border]`.
Transition: `transition-all duration-[--duration-normal]`.

**Step 2: Create ThemeToggle**

DropdownMenu with three options: Light (`SunIcon`), Dark (`MoonIcon`), System (`MonitorIcon`). Trigger: icon button, current theme icon shown. Uses `useTheme()` hook.

**Step 3: Create Pagination**

Props: `page`, `totalPages`, `onPageChange`. Simple prev/next with `CaretLeftIcon`/`CaretRightIcon`. Optionally shows page numbers. Uses Button ghost variant.

**Step 4: Commit**

```bash
git add src/components/ui/navigation/
git commit -m "feat(ds): add Navbar, ThemeToggle, Pagination with glassmorphism"
```

---

### Task 14: Build composite components — MultiSelect + InfoRow + ExternalLink

**Files:**
- Create: `src/components/ui/composite/multi-select.tsx`
- Create: `src/components/ui/composite/info-row.tsx`
- Create: `src/components/ui/composite/external-link.tsx`

**Step 1: Create MultiSelect**

Combines Popover + Command + Checkbox. Props: `options`, `selected`, `onSelectionChange`, `placeholder`. Trigger shows count badge when items selected. Content: Command with scrollable checkbox list.

**Step 2: Create InfoRow**

Props: `icon` (Phosphor Icon component), `children`. Layout: `flex items-center gap-2 text-sm text-[--nuwa-fg-muted]`. Icon: `size-4 shrink-0`. Text: truncated.

**Step 3: Create ExternalLink**

Props: `href`, `icon` (Phosphor Icon), `label`. Opens in new tab. Style: `text-sm text-[--nuwa-fg-muted] hover:text-[--nuwa-fg] transition-colors inline-flex items-center gap-1.5`.

**Step 4: Commit**

```bash
git add src/components/ui/composite/
git commit -m "feat(ds): add MultiSelect, InfoRow, ExternalLink composites"
```

---

### Task 15: Build composite components — FileUpload + SortableHeader + FilterBar

**Files:**
- Create: `src/components/ui/composite/file-upload.tsx`
- Create: `src/components/ui/composite/sortable-header.tsx`
- Create: `src/components/ui/composite/filter-bar.tsx`

**Step 1: Create FileUpload**

Props: `accept`, `onFileSelect`, `label`. Hidden native input + styled trigger button with `UploadSimpleIcon`. Shows file name after selection.

**Step 2: Create SortableHeader**

Props: `label`, `sorted` (asc/desc/false), `onSort`. Renders as `<button>` inside table header. Shows `ArrowsDownUpIcon`, rotates on sort direction.

**Step 3: Create FilterBar**

Props: `children` (filter components), `onClear`, `activeCount`. Horizontal flex container with clear button. Shows active count badge.

**Step 4: Commit**

```bash
git add src/components/ui/composite/
git commit -m "feat(ds): add FileUpload, SortableHeader, FilterBar composites"
```

---

### Task 16: Create barrel exports + CLAUDE.md for ui/

**Files:**
- Create: `src/components/ui/index.ts` (barrel export)
- Create: `src/components/ui/CLAUDE.md`

**Step 1: Create barrel export**

Single `index.ts` that re-exports everything from all subdirectories. This allows `import { Button, Dialog, Badge } from "@/components/ui"`.

**Step 2: Create CLAUDE.md**

Document the ui/ directory structure, each subdirectory's purpose, and each component's one-line description.

**Step 3: Verify build**

Run: `npm run build`
Expected: Build succeeds (business components will have broken imports — expected, Phase 4 fixes that)

**Step 4: Commit**

```bash
git add src/components/ui/
git commit -m "feat(ds): add barrel exports and CLAUDE.md for UI component library"
```

---

## Phase 3: Layout Integration

### Task 17: Update root layout + provider tree

**Files:**
- Modify: `src/routes/__root.tsx`
- Modify: `src/routes/_authenticated.tsx`

**Step 1: Update `__root.tsx`**

Add `NuwaIconProvider` to the provider tree. Replace `Sonner` import with new Toast. Wrap children: `WagmiProvider > QueryClientProvider > RainbowKitProvider > ThemeProvider > NuwaIconProvider > Outlet`.

**Step 2: Update `_authenticated.tsx`**

Replace old Navbar import with new `@/components/ui/navigation/navbar`. Replace layout structure to use `Section` + `Container` instead of raw divs. The authenticated layout becomes: fixed Navbar at top + scrollable main content area with `pt-14` (navbar height).

**Step 3: Verify**

Run: `npm run dev`
Expected: App loads with new Navbar, glassmorphism on scroll, Geist font active, OKLCH colors visible.

**Step 4: Commit**

```bash
git add src/routes/__root.tsx src/routes/_authenticated.tsx
git commit -m "feat(ds): integrate Nuwa providers and layout into route tree"
```

---

## Phase 4: Business Component Migration

> For each task: update imports (lucide→phosphor, old ui→new ui), adapt to new token system, convert card-heavy layouts to full-width where appropriate.

### Task 18: Migrate auth components

**Files:**
- Modify: `src/components/auth/email-login.tsx`
- Modify: `src/components/auth/google-login.tsx`
- Modify: `src/components/auth/wallet-connect.tsx`

Replace all `lucide-react` imports with `@phosphor-icons/react`. Replace `@/components/ui/button` → `@/components/ui/primitives/button`. Replace `@/components/ui/input` → `@/components/ui/primitives/input`. Update any hardcoded colors to Nuwa tokens.

**Commit:** `refactor(ds): migrate auth components to Nuwa DS`

---

### Task 19: Migrate dashboard components

**Files:**
- Rewrite: `src/components/dashboard/credit-display.tsx` (use MetricDisplay + ProgressBar)
- Rewrite: `src/components/dashboard/plan-card.tsx` (use new Badge + Card)
- Modify: `src/routes/_authenticated/dashboard/index.tsx` (full-width layout)

Replace Card-grid layout with `Section > Container` + full-width MetricDisplay components. Replace lucide icons with Phosphor.

**Commit:** `refactor(ds): migrate dashboard to full-width Nuwa layout`

---

### Task 20: Migrate profiles components

**Files:**
- Modify: `src/components/profiles/profile-table.tsx`
- Rewrite: `src/components/profiles/profile-detail.tsx` (rename from profile-card.tsx, full-width)
- Modify: `src/components/profiles/profile-filters.tsx` (use new MultiSelect + FilterBar)
- Modify: `src/components/profiles/import-csv-dialog.tsx` (use new Dialog + FileUpload)
- Modify: `src/routes/_authenticated/profiles/index.tsx`
- Modify: `src/routes/_authenticated/profiles/$profileId.tsx`

ProfileTable: Update all imports. Use new Table, Badge, Checkbox, SortableHeader, StatusDot. Replace lucide icons.

ProfileDetail (was ProfileCard): Convert from card-based to full-width Section layout. Use InfoRow, ExternalLink, Badge composites. Replace all lucide icons.

ProfileFilters: Replace old popover+command filter pattern with new MultiSelect + FilterBar.

ImportCsvDialog: Use new Dialog + FileUpload.

**Commit:** `refactor(ds): migrate profiles to Nuwa DS with full-width detail`

---

### Task 21: Migrate discover components

**Files:**
- Modify: `src/components/discover/search-results-table.tsx`
- Modify: `src/components/discover/import-dialog.tsx`
- Modify: `src/routes/_authenticated/discover/index.tsx`

Update all imports. Use new Table, Avatar, Badge, Checkbox, Button, Dialog. Replace lucide icons with Phosphor. Update page layout to use Section + Container.

**Commit:** `refactor(ds): migrate discover to Nuwa DS`

---

### Task 22: Migrate signals components

**Files:**
- Modify: `src/components/signals/signal-card.tsx`
- Modify: `src/components/signals/signal-summary.tsx`

SignalCard: Replace hardcoded severity colors with `SEVERITY_THEME` from `@/lib/severity-theme`. Use new Collapsible, Badge. Replace lucide icons.

SignalSummary: Use new StatusDot + Tooltip. Replace hardcoded dot colors with `SEVERITY_THEME`.

**Commit:** `refactor(ds): migrate signals to unified severity theme`

---

### Task 23: Migrate investigate components

**Files:**
- Modify: `src/components/investigate/investigation-terminal.tsx`
- Modify: `src/components/investigate/terminal-line.tsx`
- Modify: `src/components/investigate/phase-header.tsx`
- Modify: `src/components/investigate/risk-summary.tsx`
- Modify: `src/routes/_authenticated/investigate/$profileId.tsx`

Terminal: Replace hardcoded `bg-zinc-950 border-zinc-800` with `bg-[--nuwa-bg] border-[--nuwa-border]`. Cursor color: `bg-[--nuwa-accent]`. Replace `text-cyan-400` in phase header with `text-[--nuwa-accent]`.

TerminalLine: Replace hardcoded type colors with semantic tokens (`text-[--nuwa-success]`, `text-[--nuwa-warning]`, `text-[--nuwa-error]`).

RiskSummary: Use `SEVERITY_THEME` from `@/lib/severity-theme`. Replace hardcoded bg/text classes.

**Commit:** `refactor(ds): migrate investigation terminal to Nuwa tokens`

---

## Phase 5: Cleanup + Documentation

### Task 24: Remove old dependencies

**Files:**
- Modify: `package.json`

**Step 1: Uninstall lucide-react**

Run: `npm uninstall lucide-react`

**Step 2: Remove shadcn dev dependency**

Run: `npm uninstall shadcn tw-animate-css`

**Step 3: Remove unused Radix packages (if any individual packages exist)**

Check `package.json` for any `@radix-ui/react-*` individual packages that are redundant with the `radix-ui` monorepo.

**Step 4: Delete `components.json`**

```bash
rm components.json
```

**Step 5: Verify build**

Run: `npm run build`
Expected: Zero warnings, zero errors.

**Step 6: Commit**

```bash
git add -A
git commit -m "chore(ds): remove lucide-react, shadcn, tw-animate-css dependencies"
```

---

### Task 25: Update all CLAUDE.md documentation

**Files:**
- Modify: `/CLAUDE.md` (root L1)
- Create/Update: `src/components/CLAUDE.md` (L2)
- Create/Update: `src/components/ui/CLAUDE.md` (L2)
- Create/Update: `src/styles/CLAUDE.md` (L2)
- Create/Update: `src/lib/CLAUDE.md` (L2)

**Step 1: Update root CLAUDE.md**

Update tech stack line: remove `shadcn/ui`, add `Radix UI + CVA + Phosphor Icons`. Update directory tree to reflect new `styles/` directory and `ui/` subdirectories.

**Step 2: Create/update module-level CLAUDE.md files**

Each L2 document lists all files with one-line descriptions and the `[PROTOCOL]` tag.

**Step 3: Verify L3 headers**

Spot-check 5-10 modified files to ensure `[INPUT]`, `[OUTPUT]`, `[POS]`, `[PROTOCOL]` headers are present and accurate.

**Step 4: Commit**

```bash
git add -A
git commit -m "docs(ds): update all CLAUDE.md for Nuwa Design System architecture"
```

---

### Task 26: Final verification

**Step 1: Full build**

Run: `npm run build`
Expected: Success with zero errors

**Step 2: Dev server smoke test**

Run: `npm run dev`

Manually verify:
- [ ] Login page renders (auth components)
- [ ] Dashboard shows metrics (MetricDisplay, ProgressBar)
- [ ] Profiles table loads (Table, Badge, StatusDot, Pagination)
- [ ] Profile detail renders (InfoRow, ExternalLink, full-width layout)
- [ ] Discover search works (Table, Avatar, Dialog)
- [ ] Investigation terminal streams (Nuwa accent cursor, severity colors)
- [ ] Theme toggle works (Light → Dark → System)
- [ ] Navbar glassmorphism on scroll
- [ ] All Phosphor icons render correctly

**Step 3: Lint check**

Run: `npm run lint`
Expected: No errors

**Step 4: Final commit (if any fixes needed)**

```bash
git add -A
git commit -m "fix(ds): address final visual polish issues"
```
