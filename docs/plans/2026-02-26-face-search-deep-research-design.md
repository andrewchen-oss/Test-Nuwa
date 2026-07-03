# Face Search & Deep Research — Frontend Design

## Overview

Two independent top-level features migrated from Nuwa 1.0 backend, built with Nuwa Design System.

- **Face Search**: Upload face image → FaceCheck.id async matching → results grid
- **Deep Research**: Input query → SSE streaming structured report (identity/summary/blocks)

## Routes

```
src/routes/_authenticated/
├── face-search/
│   └── index.tsx              ← /face-search 双栏页面
├── research/
│   ├── index.tsx              ← /research 侧边栏+主区域
│   └── $researchId.tsx        ← /research/:id 公开报告详情
```

Navbar: 新增 "Face Search" + "Deep Research" 链接，位于 Investigate 之后。

## Backend API

### Face Search (`/api/face-search/`)

| Method | Path | Purpose | Cost |
|--------|------|---------|------|
| POST | `/facecheck/upload` | 上传图片 (multipart, JPEG/PNG ≤5MB) | 3 credits |
| GET | `/facecheck/{search_id}` | 轮询结果 (PENDING/SUCCESS/FAILED) | — |
| GET | `/history?page&limit` | 分页历史 (Pro 48h, Elite/Ultra 全量) | — |
| GET | `/history/{history_id}` | 历史详情 | — |
| PUT | `/history/{history_id}` | 保存 top 10 结果 | — |

### Deep Research (`/api/research/`)

| Method | Path | Purpose | Cost |
|--------|------|---------|------|
| POST | `/` | 创建研究 + SSE 流式返回 | pro=3 credits |
| GET | `/` | 研究列表 (?limit, 默认20) | — |
| GET | `/{research_id}` | 研究详情 (公开可分享) | — |
| DELETE | `/{research_id}` | 删除研究 (owner only) | — |

## Page Layouts

### Face Search — 双栏布局

```
┌──────────────┬──────────────────────────────┐
│ 左栏 (320px)  │ 右栏 (flex-1)                │
│              │                              │
│ [上传区域]    │ [搜索结果 / 空状态]           │
│  拖拽/点击    │                              │
│  图片预览     │  匹配卡片网格                 │
│              │  (人脸缩略图+分数+来源URL)     │
│ ─────────── │                              │
│ 搜索历史列表  │                              │
│  缩略图+时间  │                              │
│  点击→右栏    │                              │
└──────────────┴──────────────────────────────┘
```

### Deep Research — 侧边栏 + 主区域

```
┌────────────┬────────────────────────────────┐
│ 侧边栏      │ 主区域                         │
│ (280px)     │                               │
│ [+ 新研究]  │ [输入框 + model选择 + 提交]     │
│             │                               │
│ 历史列表     │ [流式报告渲染区]               │
│  标题+时间   │  → identity 卡片              │
│  状态标识    │  → summary 段落+引用           │
│  DELETE      │  → blocks (timeline/edu/...)   │
└────────────┴────────────────────────────────┘

/research/:id → 同报告渲染组件，全宽，无侧边栏，公开可分享
```

## Types (`src/types/api.ts`)

### Face Search

```typescript
interface FaceSearchUploadResponse {
  id_search: string;
  history_id: string;
  message: string;
}

interface FaceSearchPollResponse {
  status: "PENDING" | "SUCCESS" | "FAILED";
  data: string | FaceSearchMatch[];
  progress?: string;
}

interface FaceSearchMatch {
  base64: string;
  score: number;
  url: string;
  image_url?: string;
}

interface FaceSearchHistoryItem {
  id: string;
  search_image_url: string;
  result_count: number;
  created_at: string;
}

interface FaceSearchHistoryDetail {
  id: string;
  search_image_url: string;
  facecheck_results: FaceSearchMatch[] | null;
  created_at: string;
}
```

### Deep Research

```typescript
interface ResearchListItem {
  id: string;
  input: string;
  model: "mini" | "pro" | "auto";
  status: "pending" | "in_progress" | "completed" | "failed";
  created_at: string;
  completed_at: string | null;
}

interface ResearchDetail extends ResearchListItem {
  content: string | null;
  report: ResearchReport | null;
  sources: ResearchSource[] | null;
  error: string | null;
  response_time: number | null;
}

interface ResearchReport {
  identity: {
    name: string;
    title: string;
    avatarUrl: string;
    locations: string[];
    links: { platform: string; url: string }[];
  };
  summary: {
    text: string;
    sourceTags: { label: string; url: string; extraCount?: number }[];
  }[];
  blocks: ResearchBlock[];
}

interface ResearchBlock {
  type: "timeline" | "education" | "projects" | "writing" | "list";
  title: string;
  items: ResearchBlockItem[];
}

interface ResearchBlockItem {
  role?: string;
  organization?: string;
  startDate?: string;
  endDate?: string;
  description?: string;
  name?: string;
  title?: string;
  url?: string;
  date?: string;
  platform?: string;
  text?: string;
  sourceTags?: { label: string; url: string; extraCount?: number }[];
}

interface ResearchSource {
  label: string;
  url: string;
}
```

## Hooks

### `src/hooks/use-face-search.ts`

```typescript
useFaceSearchUpload()       // useMutation — POST /face-search/facecheck/upload (multipart)
useFaceSearchPoll(id)       // useQuery — refetchInterval 3s, stops when !PENDING
useFaceSearchHistory(page)  // useQuery — GET /face-search/history
useFaceSearchDetail(id)     // useQuery — GET /face-search/history/{id}
useSaveFaceSearchResults()  // useMutation — PUT /face-search/history/{id}
```

### `src/hooks/use-research.ts`

```typescript
useResearchList(limit?)     // useQuery — GET /research
useResearchDetail(id)       // useQuery — GET /research/{id}
useDeleteResearch()         // useMutation — DELETE /research/{id}
useCreateResearch()         // custom hook: POST → SSE stream → progressive report state
```

## Components

### Face Search (`src/components/face-search/`)

```
face-search/
├── upload-panel.tsx        ← 图片上传 (拖拽+点击+预览+验证)
├── search-history.tsx      ← 历史列表 (缩略图+时间+结果数)
├── search-progress.tsx     ← 轮询等待态 (进度条+百分比)
├── result-grid.tsx         ← 匹配结果网格
└── match-card.tsx          ← 单个匹配卡片 (人脸图+分数+来源)
```

### Deep Research (`src/components/research/`)

```
research/
├── research-sidebar.tsx       ← 侧边栏 (新建+历史+删除)
├── research-input.tsx         ← 输入区 (查询+model+提交+credit)
├── research-report.tsx        ← 报告容器 (编排子组件)
├── report-identity.tsx        ← identity 卡片
├── report-summary.tsx         ← summary 段落+引用
├── report-block.tsx           ← block 分发器
├── block-timeline.tsx         ← timeline 类型
├── block-education.tsx        ← education 类型
├── block-projects.tsx         ← projects/writing 类型
├── block-list.tsx             ← list 类型
└── source-tag.tsx             ← 引用标签
```

## Data Flow

### Face Search State Machine

```typescript
type FaceSearchState =
  | { phase: "idle" }
  | { phase: "uploading" }
  | { phase: "polling"; searchId: string; historyId: string }
  | { phase: "results"; matches: FaceSearchMatch[]; historyId: string }
  | { phase: "history"; historyId: string }
  | { phase: "error"; message: string }
```

```
拖入图片 → 前端验证 → POST upload → 轮询 poll (3s interval)
  → PENDING: 更新进度条
  → SUCCESS: 渲染结果 + PUT 保存 + invalidate history
  → FAILED: 显示错误
点击历史项 → GET detail → 右栏渲染已保存结果
```

### Deep Research SSE Flow

```
输入查询 → POST /research (SSE)
  → init event: 拿到 researchId
  → message events: 逐步解析 delta.content 构建 report
    → identity 到达 → 渲染 identity 卡片
    → summary 到达 → 渲染 summary 段落
    → blocks 逐个到达 → 依次渲染 block 组件
  → done event: invalidate research-list
  → error event: 显示错误 banner
```

SSE 用 `fetch` + `ReadableStream` (非 EventSource，因需 POST + auth header)。
`mergeReport()` 深度合并：identity 覆盖写，summary/blocks append。

## Error Handling

| Error | Handling |
|-------|----------|
| 400 格式/无人脸 | toast.error, 保持 idle |
| 403 余额不足 | toast.error "需要 3 credits" |
| 403 无订阅 | toast.error, 引导 dashboard |
| 轮询 FAILED | 右栏 error 态 |
| SSE error event | 报告区 error banner |
| 网络断开 | toast.error, 保留已渲染内容 |
| 401 | api 拦截器自动登出 |

## Visual Design

### Face Search

- 上传区: `GlassPanel` + 虚线边框, 拖拽高亮 `border-[--nuwa-accent]`
- 匹配卡片: `Card` + 人脸缩略图 + 分数 Badge (≥90% green, 70-89% yellow, <70% gray) + 来源域名
- 历史项: 小缩略图 40x40 + 时间 + 结果数, 选中态左侧 accent 边线

### Deep Research

- Identity: `GlassPanel` + Avatar + 姓名/职位 + 平台图标行
- Summary: 段落文字 + 行内 source-tag Badge
- Blocks: 每个 `Card`, timeline 左侧竖线+圆点, projects 网格
- 渐进动画: `opacity 0→1 + translateY 8→0`, 300ms
- 流式骨架: `Skeleton` 占位, 底部脉冲光标 `●`

### Shared

- `Section`, `Container`, `GlassPanel`, `Card` 布局
- `text-[--nuwa-fg]` / `text-[--nuwa-fg-muted]` 色彩
- Phosphor Icons, weight="regular"
- Dark mode: CSS 变量自动切换
