# styles/

> L2 | 父级: /CLAUDE.md

Nuwa Design System 的 CSS token 层, 基于 OKLCH 色彩空间 + Geist 字体 + 毛玻璃效果

## 成员清单

- `index.css`: CSS 入口, 聚合 tailwindcss + reset + tokens + utilities
- `tokens.css`: 全局 CSS 变量 (OKLCH 颜色/字体/字号/圆角/阴影/动效/容器/Tailwind 色彩映射), 含 light/dark 两套主题
- `reset.css`: 基础 reset 规则 + Geist 可变字体 @font-face 声明
- `utilities.css`: Tailwind v4 @utility 工具类 (排版: display/heading/title/subtitle/body/label/caption, 毛玻璃: glass/glass-heavy/glass-accent, 动画: animate-fade-slide-up, 移动端: mobile-sidebar-backdrop)

## 架构说明

```
index.css          ← main.tsx 导入此入口
  ├── tailwindcss  ← Tailwind v4 核心
  ├── reset.css    ← 字体加载 + 基础样式
  ├── tokens.css   ← 设计 token (@theme inline + :root/.dark 变量)
  └── utilities.css ← @utility 自定义工具类
```

字体文件位于 `public/fonts/` (从 geist npm 包复制的可变字体 woff2)

[PROTOCOL]: 变更时更新此头部, 然后检查 CLAUDE.md
