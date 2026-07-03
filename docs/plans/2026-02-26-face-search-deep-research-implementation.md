# Face Search & Deep Research — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add Face Search (image upload → FaceCheck.id async matching → results grid) and Deep Research (query → SSE streaming structured report) as two independent top-level routes.

**Architecture:** Each feature gets: types in `api.ts`, a custom hook, a component directory, and route files. Face Search uses polling (useQuery + refetchInterval). Deep Research uses fetch + ReadableStream for SSE with POST body + auth headers. Both follow existing patterns (eventToLines in investigation, SearchResultsTable in discover).

**Tech Stack:** React 19, TanStack Router/Query, Tailwind v4, Nuwa DS (GlassPanel/Card/EmptyState/Spinner/ProgressBar), Phosphor Icons, Axios, sonner toast.

---

### Task 1: Add Face Search & Deep Research types

**Files:**
- Modify: `src/types/api.ts`

**Step 1: Add Face Search types to api.ts**

Append after the Investigation section:

```typescript
// ─── Face Search ───────────────────────────────────────────────────────────

export interface FaceSearchUploadResponse {
  id_search: string;
  history_id: string;
  message: string;
}

export interface FaceSearchPollResponse {
  status: "PENDING" | "SUCCESS" | "FAILED";
  data: string | FaceSearchMatch[];
  progress?: string;
}

export interface FaceSearchMatch {
  base64: string;
  score: number;
  url: string;
  image_url?: string;
}

export interface FaceSearchHistoryItem {
  id: string;
  search_image_url: string;
  result_count: number;
  created_at: string;
}

export interface FaceSearchHistoryDetail {
  id: string;
  search_image_url: string;
  facecheck_results: FaceSearchMatch[] | null;
  created_at: string;
}

export interface FaceSearchHistoryListResponse {
  success: boolean;
  data: FaceSearchHistoryItem[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    total_pages: number;
  };
}
```

**Step 2: Add Deep Research types to api.ts**

Append after Face Search section:

```typescript
// ─── Deep Research ─────────────────────────────────────────────────────────

export interface ResearchListItem {
  id: string;
  input: string;
  model: "mini" | "pro" | "auto";
  status: "pending" | "in_progress" | "completed" | "failed";
  created_at: string;
  completed_at: string | null;
}

export interface ResearchDetail extends ResearchListItem {
  content: string | null;
  report: ResearchReport | null;
  sources: ResearchSource[] | null;
  error: string | null;
  response_time: number | null;
}

export interface ResearchReport {
  identity: {
    name: string;
    title: string;
    avatarUrl: string;
    locations: string[];
    links: { platform: string; url: string }[];
  };
  summary: {
    text: string;
    sourceTags: ResearchSourceTag[];
  }[];
  blocks: ResearchBlock[];
}

export interface ResearchBlock {
  type: "timeline" | "education" | "projects" | "writing" | "list";
  title: string;
  items: ResearchBlockItem[];
}

export interface ResearchBlockItem {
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
  sourceTags?: ResearchSourceTag[];
}

export interface ResearchSourceTag {
  label: string;
  url: string;
  extraCount?: number;
}

export interface ResearchSource {
  label: string;
  url: string;
}

export interface ResearchListResponse {
  researches: ResearchListItem[];
}
```

**Step 3: Update L3 header of api.ts**

Update the `[OUTPUT]` line to include the new types.

**Step 4: Commit**

```bash
git add src/types/api.ts
git commit -m "feat: add Face Search & Deep Research types to api.ts"
```

---

### Task 2: Create use-face-search hook

**Files:**
- Create: `src/hooks/use-face-search.ts`

**Step 1: Write the hook**

```typescript
/**
 * [INPUT]: 依赖 react, @tanstack/react-query, @/lib/api, @/types/api
 * [OUTPUT]: 对外提供 useFaceSearchUpload, useFaceSearchPoll, useFaceSearchHistory, useFaceSearchDetail, useSaveFaceSearchResults
 * [POS]: hooks 的人脸搜索操作层, 管理上传+轮询+历史
 * [PROTOCOL]: 变更时更新此头部, 然后检查 CLAUDE.md
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type {
  FaceSearchUploadResponse,
  FaceSearchPollResponse,
  FaceSearchMatch,
  FaceSearchHistoryListResponse,
  FaceSearchHistoryDetail,
} from "@/types/api";

// ─── 上传图片 ────────────────────────────────────────────────────────────────

export function useFaceSearchUpload() {
  return useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("image", file);
      const { data } = await api.post<FaceSearchUploadResponse>(
        "/face-search/facecheck/upload",
        formData,
        { headers: { "Content-Type": "multipart/form-data" } },
      );
      return data;
    },
  });
}

// ─── 轮询搜索结果 ────────────────────────────────────────────────────────────

export function useFaceSearchPoll(searchId: string | null) {
  return useQuery({
    queryKey: ["face-search-poll", searchId],
    queryFn: async () => {
      const { data } = await api.get<FaceSearchPollResponse>(
        `/face-search/facecheck/${searchId}`,
      );
      return data;
    },
    enabled: !!searchId,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === "PENDING" ? 3000 : false;
    },
  });
}

// ─── 搜索历史列表 ────────────────────────────────────────────────────────────

export function useFaceSearchHistory(page: number, limit = 10) {
  return useQuery({
    queryKey: ["face-search-history", { page, limit }],
    queryFn: async () => {
      const { data } = await api.get<FaceSearchHistoryListResponse>(
        "/face-search/history",
        { params: { page, limit } },
      );
      return data;
    },
  });
}

// ─── 搜索历史详情 ────────────────────────────────────────────────────────────

export function useFaceSearchDetail(historyId: string | null) {
  return useQuery({
    queryKey: ["face-search-detail", historyId],
    queryFn: async () => {
      const { data } = await api.get<{ success: boolean; data: FaceSearchHistoryDetail }>(
        `/face-search/history/${historyId}`,
      );
      return data.data;
    },
    enabled: !!historyId,
  });
}

// ─── 保存搜索结果 ────────────────────────────────────────────────────────────

export function useSaveFaceSearchResults() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      historyId,
      results,
    }: {
      historyId: string;
      results: FaceSearchMatch[];
    }) => {
      await api.put(`/face-search/history/${historyId}`, {
        faceCheckResults: results,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["face-search-history"] });
    },
  });
}
```

**Step 2: Update hooks/CLAUDE.md**

Add `use-face-search.ts` entry.

**Step 3: Commit**

```bash
git add src/hooks/use-face-search.ts src/hooks/CLAUDE.md
git commit -m "feat: add use-face-search hook (upload, poll, history, save)"
```

---

### Task 3: Create use-research hook

**Files:**
- Create: `src/hooks/use-research.ts`

**Step 1: Write the hook**

Key: `useCreateResearch` uses `fetch` + `ReadableStream` (not EventSource) because POST + custom auth headers are needed. It progressively merges incoming SSE deltas into a `ResearchReport` state.

```typescript
/**
 * [INPUT]: 依赖 react, @tanstack/react-query, @/lib/api, @/stores/auth-store, @/types/api
 * [OUTPUT]: 对外提供 useResearchList, useResearchDetail, useDeleteResearch, useCreateResearch
 * [POS]: hooks 的深度研究操作层, 管理 SSE 流式报告 + CRUD
 * [PROTOCOL]: 变更时更新此头部, 然后检查 CLAUDE.md
 */

import { useState, useCallback, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import type {
  ResearchListResponse,
  ResearchDetail,
  ResearchReport,
  ResearchSource,
} from "@/types/api";

// ─── 研究列表 ────────────────────────────────────────────────────────────────

export function useResearchList(limit = 20) {
  return useQuery({
    queryKey: ["research-list", { limit }],
    queryFn: async () => {
      const { data } = await api.get<ResearchListResponse>("/research", {
        params: { limit },
      });
      return data;
    },
  });
}

// ─── 研究详情 ────────────────────────────────────────────────────────────────

export function useResearchDetail(researchId: string | null) {
  return useQuery({
    queryKey: ["research-detail", researchId],
    queryFn: async () => {
      const { data } = await api.get<ResearchDetail>(
        `/research/${researchId}`,
      );
      return data;
    },
    enabled: !!researchId,
  });
}

// ─── 删除研究 ────────────────────────────────────────────────────────────────

export function useDeleteResearch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (researchId: string) => {
      await api.delete(`/research/${researchId}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["research-list"] });
    },
  });
}

// ─── 流式状态类型 ────────────────────────────────────────────────────────────

export type ResearchStreamStatus = "idle" | "streaming" | "completed" | "error";

// ─── 创建研究 (SSE 流) ──────────────────────────────────────────────────────

export function useCreateResearch() {
  const [report, setReport] = useState<Partial<ResearchReport> | null>(null);
  const [sources, setSources] = useState<ResearchSource[]>([]);
  const [streamStatus, setStreamStatus] = useState<ResearchStreamStatus>("idle");
  const [researchId, setResearchId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const queryClient = useQueryClient();

  const start = useCallback(
    async (input: string, model: "mini" | "pro" | "auto") => {
      // 重置状态
      setReport(null);
      setSources([]);
      setError(null);
      setResearchId(null);
      setStreamStatus("streaming");

      // 准备请求
      const token = useAuthStore.getState().token;
      const baseUrl = import.meta.env.VITE_API_URL || "";
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const response = await fetch(`${baseUrl}/api/research`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ input, model }),
          signal: controller.signal,
        });

        if (!response.ok) {
          const errBody = await response.text();
          throw new Error(errBody || `HTTP ${response.status}`);
        }

        const reader = response.body!.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const segments = buffer.split("\n\n");
          buffer = segments.pop()!;

          for (const segment of segments) {
            processSSESegment(segment, {
              setResearchId,
              setReport,
              setSources,
              setStreamStatus,
              setError,
            });
          }
        }

        // 处理剩余 buffer
        if (buffer.trim()) {
          processSSESegment(buffer, {
            setResearchId,
            setReport,
            setSources,
            setStreamStatus,
            setError,
          });
        }

        setStreamStatus((prev) => (prev === "error" ? "error" : "completed"));
        queryClient.invalidateQueries({ queryKey: ["research-list"] });
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setError((err as Error).message);
        setStreamStatus("error");
      }
    },
    [queryClient],
  );

  const abort = useCallback(() => {
    abortRef.current?.abort();
    setStreamStatus("idle");
  }, []);

  const reset = useCallback(() => {
    setReport(null);
    setSources([]);
    setError(null);
    setResearchId(null);
    setStreamStatus("idle");
  }, []);

  return { report, sources, streamStatus, researchId, error, start, abort, reset };
}

// ─── SSE 行解析 ─────────────────────────────────────────────────────────────

interface SSEHandlers {
  setResearchId: (id: string) => void;
  setReport: React.Dispatch<React.SetStateAction<Partial<ResearchReport> | null>>;
  setSources: React.Dispatch<React.SetStateAction<ResearchSource[]>>;
  setStreamStatus: React.Dispatch<React.SetStateAction<ResearchStreamStatus>>;
  setError: (err: string) => void;
}

function processSSESegment(segment: string, handlers: SSEHandlers) {
  for (const line of segment.split("\n")) {
    if (!line.startsWith("data: ")) continue;
    const raw = line.slice(6).trim();
    if (!raw || raw === "[DONE]") continue;

    try {
      const json = JSON.parse(raw);

      // init 事件
      if (json.type === "init" && json.researchId) {
        handlers.setResearchId(json.researchId);
        continue;
      }

      // error 事件
      if (json.error) {
        handlers.setError(json.error);
        handlers.setStreamStatus("error");
        continue;
      }

      // delta 内容
      const delta = json.choices?.[0]?.delta;
      if (!delta) continue;

      // sources
      if (delta.sources) {
        handlers.setSources(delta.sources);
      }

      // content (structured report 或 string)
      if (delta.content && typeof delta.content === "object") {
        handlers.setReport((prev) => mergeReport(prev, delta.content));
      }
    } catch {
      // 非 JSON 行, 跳过
    }
  }
}

// ─── 渐进合并 report ────────────────────────────────────────────────────────

function mergeReport(
  prev: Partial<ResearchReport> | null,
  incoming: Partial<ResearchReport>,
): Partial<ResearchReport> {
  const base = prev || {};
  return {
    ...base,
    identity: incoming.identity || base.identity,
    summary: incoming.summary || base.summary,
    blocks: incoming.blocks || base.blocks,
  };
}
```

**Step 2: Update hooks/CLAUDE.md**

Add `use-research.ts` entry.

**Step 3: Commit**

```bash
git add src/hooks/use-research.ts src/hooks/CLAUDE.md
git commit -m "feat: add use-research hook (SSE streaming, CRUD, progressive report)"
```

---

### Task 4: Build Face Search components

**Files:**
- Create: `src/components/face-search/CLAUDE.md`
- Create: `src/components/face-search/upload-panel.tsx`
- Create: `src/components/face-search/search-history.tsx`
- Create: `src/components/face-search/search-progress.tsx`
- Create: `src/components/face-search/result-grid.tsx`
- Create: `src/components/face-search/match-card.tsx`

**Step 1: Create CLAUDE.md for face-search**

```markdown
# face-search/

> L2 | 父级: components/CLAUDE.md

人脸搜索组件, 上传图片 → FaceCheck.id 异步匹配 → 结果展示。

## 成员清单

- `upload-panel.tsx`: 图片上传面板, 拖拽+点击+预览+前端验证 (JPEG/PNG ≤5MB)
- `search-history.tsx`: 搜索历史列表, 缩略图+时间+结果数, 点击选中切换右栏
- `search-progress.tsx`: 搜索进度展示, ProgressBar+百分比+动画
- `result-grid.tsx`: 匹配结果网格容器, 编排 match-card 卡片
- `match-card.tsx`: 单个匹配卡片, 人脸缩略图+相似度分数+来源链接

[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
```

**Step 2: Create upload-panel.tsx**

Key behavior:
- Drag & drop zone with `GlassPanel` + dashed border
- Client-side validation: JPEG/PNG only, ≤5MB
- Image preview after selection
- "重新选择" button to reset

```typescript
/**
 * [INPUT]: 依赖 react, @/components/ui (GlassPanel, Button), @phosphor-icons/react, @/lib/utils
 * [OUTPUT]: 对外提供 UploadPanel 组件
 * [POS]: face-search 的图片上传区, 拖拽/点击上传 + 预览
 * [PROTOCOL]: 变更时更新此头部, 然后检查 CLAUDE.md
 */
```

Props: `onUpload: (file: File) => void`, `isUploading: boolean`, `className?: string`

Internal state: `preview: string | null`, `dragOver: boolean`

Drag events on GlassPanel: `onDragOver`, `onDragLeave`, `onDrop` → validate → set preview → call onUpload.

Hidden `<input type="file" accept="image/jpeg,image/png">` triggered by click on the panel.

Validation helper: check `file.type` in `["image/jpeg", "image/png"]` and `file.size <= 5 * 1024 * 1024`, toast.error on failure.

Layout:
- No preview: centered icon (ImageSquare) + "拖拽或点击上传人脸图片" + "支持 JPEG/PNG, 最大 5MB"
- With preview: `<img>` + overlay "重新选择" button
- Uploading: Spinner overlay

**Step 3: Create search-history.tsx**

Props: `items: FaceSearchHistoryItem[]`, `selectedId: string | null`, `onSelect: (id: string) => void`, `page: number`, `totalPages: number`, `onPageChange: (page: number) => void`, `isLoading: boolean`

Renders list of history items. Each item: 40x40 thumbnail (`search_image_url`), relative time, result_count Badge. Selected item: left accent border + bg highlight. Uses `Pagination` component at bottom.

**Step 4: Create search-progress.tsx**

Props: `progress?: string`

Displays `ProgressBar` (parse progress string "35%" to number) + text "搜索中... {progress}" + Spinner. Centered in parent.

**Step 5: Create match-card.tsx**

Props: `match: FaceSearchMatch`

`Card` with: base64 image (or image_url fallback), score Badge (color by threshold: ≥90 green, ≥70 yellow, <70 gray), source URL as `ExternalLink` showing domain. Hover: subtle lift.

**Step 6: Create result-grid.tsx**

Props: `matches: FaceSearchMatch[]`

CSS grid: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4`. Maps over matches rendering `MatchCard`. Shows result count header.

**Step 7: Commit**

```bash
git add src/components/face-search/
git commit -m "feat: add face search components (upload, history, progress, results)"
```

---

### Task 5: Build Deep Research components

**Files:**
- Create: `src/components/research/CLAUDE.md`
- Create: `src/components/research/research-sidebar.tsx`
- Create: `src/components/research/research-input.tsx`
- Create: `src/components/research/research-report.tsx`
- Create: `src/components/research/report-identity.tsx`
- Create: `src/components/research/report-summary.tsx`
- Create: `src/components/research/report-block.tsx`
- Create: `src/components/research/block-timeline.tsx`
- Create: `src/components/research/block-education.tsx`
- Create: `src/components/research/block-projects.tsx`
- Create: `src/components/research/block-list.tsx`
- Create: `src/components/research/source-tag.tsx`

**Step 1: Create CLAUDE.md for research**

```markdown
# research/

> L2 | 父级: components/CLAUDE.md

深度研究组件, 输入查询 → SSE 流式结构化报告 → 渐进式渲染。

## 成员清单

- `research-sidebar.tsx`: 侧边栏, 新建按钮+历史列表+删除操作
- `research-input.tsx`: 输入区, 查询框+model选择+提交按钮+credit提示
- `research-report.tsx`: 报告容器, 编排 identity/summary/blocks 子组件, 管理骨架+动画
- `report-identity.tsx`: identity 卡片, 头像+姓名+职位+地点+平台链接图标
- `report-summary.tsx`: summary 段落, 文字+行内 source-tag 引用标签
- `report-block.tsx`: block 分发器, 按 type 路由到 timeline/education/projects/list
- `block-timeline.tsx`: timeline 类型渲染, 左侧竖线+圆点时间轴
- `block-education.tsx`: education 类型渲染
- `block-projects.tsx`: projects/writing 类型渲染, 卡片网格
- `block-list.tsx`: list 类型渲染, 圆点列表
- `source-tag.tsx`: 引用标签, Badge 样式 + 链接 + extraCount

[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
```

**Step 2: Create source-tag.tsx**

Props: `tag: ResearchSourceTag`

Renders inline Badge with `tag.label`, links to `tag.url`, shows `+{extraCount}` if present. Small text, hover underline.

**Step 3: Create report-identity.tsx**

Props: `identity: ResearchReport["identity"]`

`GlassPanel`: Avatar (from avatarUrl, fallback to initials), name as `text-xl font-bold`, title as `text-[--nuwa-fg-muted]`, locations joined, links row with platform-specific Phosphor icons (LinkedinLogo, GithubLogo, XLogo, Globe fallback) as `ExternalLink`.

**Step 4: Create report-summary.tsx**

Props: `paragraphs: ResearchReport["summary"]`

Maps over summary array. Each paragraph: `<p>` with text, followed by inline `SourceTag` components from sourceTags array.

**Step 5: Create block-timeline.tsx, block-education.tsx, block-projects.tsx, block-list.tsx**

Each receives `items: ResearchBlockItem[]`.

- **block-timeline**: vertical line left border, each item: role bold, org + date range muted, description text, sourceTags
- **block-education**: same layout as timeline but simpler (role=degree, org=school)
- **block-projects**: grid of small Cards, each: name/title bold, description, url as ExternalLink, date/platform muted
- **block-list**: `<ul>` with list-disc, each item: text, sourceTags

**Step 6: Create report-block.tsx**

Props: `block: ResearchBlock`

Switch on `block.type`:
- "timeline" → `BlockTimeline`
- "education" → `BlockEducation`
- "projects" | "writing" → `BlockProjects`
- "list" → `BlockList`

Wraps in `Card` with `CardHeader` showing `block.title`.

**Step 7: Create research-report.tsx**

Props: `report: Partial<ResearchReport> | null`, `sources: ResearchSource[]`, `isStreaming: boolean`, `error: string | null`

Layout:
- If error: red banner with error message
- If report?.identity: `<ReportIdentity>` with animate-in
- If report?.summary: `<ReportSummary>` with animate-in
- If report?.blocks: map over blocks → `<ReportBlock>` each with animate-in + staggered delay
- Remaining unfilled sections: `Skeleton` placeholders while streaming
- If streaming: pulsing cursor at bottom

animate-in class: `animate-[fadeSlideUp_300ms_ease-out]` — define as Tailwind arbitrary animation.

**Step 8: Create research-input.tsx**

Props: `onSubmit: (input: string, model: "mini" | "pro" | "auto") => void`, `isStreaming: boolean`

Input field + Select for model (mini/pro/auto) + Submit Button. Pro model shows "3 credits" Badge. Disabled while streaming. Validation: 1-2000 chars.

**Step 9: Create research-sidebar.tsx**

Props: `items: ResearchListItem[]`, `selectedId: string | null`, `onSelect: (id: string) => void`, `onNew: () => void`, `onDelete: (id: string) => void`, `isLoading: boolean`

Layout: "New Research" button at top (Plus icon), then scrollable list. Each item: `input` text truncated, time ago, status dot (in_progress=yellow, completed=green, failed=red). Selected: left accent border. Delete: TrashSimple icon on hover, with confirm.

**Step 10: Commit**

```bash
git add src/components/research/
git commit -m "feat: add deep research components (sidebar, input, report, blocks)"
```

---

### Task 6: Create Face Search route

**Files:**
- Create: `src/routes/_authenticated/face-search/index.tsx`

**Step 1: Write the Face Search page**

State machine drives the right panel:

```typescript
type FaceSearchPhase =
  | { phase: "idle" }
  | { phase: "uploading" }
  | { phase: "polling"; searchId: string; historyId: string }
  | { phase: "results"; matches: FaceSearchMatch[]; historyId: string }
  | { phase: "history"; historyId: string }
  | { phase: "error"; message: string };
```

Page structure:
```typescript
export const Route = createFileRoute("/_authenticated/face-search/")({
  component: FaceSearchPage,
});

function FaceSearchPage() {
  const [state, setState] = useState<FaceSearchPhase>({ phase: "idle" });
  const [historyPage, setHistoryPage] = useState(1);

  // Hooks
  const upload = useFaceSearchUpload();
  const searchId = state.phase === "polling" ? state.searchId : null;
  const poll = useFaceSearchPoll(searchId);
  const history = useFaceSearchHistory(historyPage);
  const historyDetailId = state.phase === "history" ? state.historyId : null;
  const detail = useFaceSearchDetail(historyDetailId);
  const save = useSaveFaceSearchResults();

  // Upload handler
  const handleUpload = (file: File) => {
    setState({ phase: "uploading" });
    upload.mutate(file, {
      onSuccess: (data) => {
        setState({ phase: "polling", searchId: data.id_search, historyId: data.history_id });
      },
      onError: (err) => {
        toast.error(err.response?.data || "上传失败");
        setState({ phase: "idle" });
      },
    });
  };

  // Poll effect: watch poll.data to transition states
  useEffect(() => {
    if (state.phase !== "polling" || !poll.data) return;
    if (poll.data.status === "SUCCESS") {
      const matches = poll.data.data as FaceSearchMatch[];
      setState({ phase: "results", matches, historyId: state.historyId });
      save.mutate({ historyId: state.historyId, results: matches });
    } else if (poll.data.status === "FAILED") {
      setState({ phase: "error", message: String(poll.data.data) });
    }
  }, [poll.data, state]);

  // History item click
  const handleHistorySelect = (id: string) => {
    setState({ phase: "history", historyId: id });
  };

  return (
    <Section spacing="sm">
      <Container>
        <div className="flex gap-6" style={{ minHeight: "calc(100vh - 8rem)" }}>
          {/* Left panel */}
          <div className="w-80 shrink-0 flex flex-col gap-4">
            <UploadPanel onUpload={handleUpload} isUploading={state.phase === "uploading"} />
            <SearchHistory
              items={history.data?.data ?? []}
              selectedId={historyDetailId}
              onSelect={handleHistorySelect}
              page={historyPage}
              totalPages={history.data?.pagination.total_pages ?? 1}
              onPageChange={setHistoryPage}
              isLoading={history.isLoading}
            />
          </div>

          {/* Right panel */}
          <div className="flex-1">
            {/* Render based on state.phase */}
          </div>
        </div>
      </Container>
    </Section>
  );
}
```

Right panel rendering:
- `idle` → `EmptyState` with ImageSquare icon + "上传图片开始搜索"
- `uploading` → `Spinner` + "检测人脸中..."
- `polling` → `SearchProgress` with poll.data?.progress
- `results` → `ResultGrid` with state.matches
- `history` → `ResultGrid` with detail.data?.facecheck_results (or Spinner while loading)
- `error` → `EmptyState` with WarningCircle icon + error message + "重试" button

**Step 2: Commit**

```bash
git add src/routes/_authenticated/face-search/
git commit -m "feat: add /face-search route with dual-pane layout"
```

---

### Task 7: Create Deep Research routes

**Files:**
- Create: `src/routes/_authenticated/research/index.tsx`
- Create: `src/routes/_authenticated/research/$researchId.tsx`

**Step 1: Write the Research main page**

```typescript
export const Route = createFileRoute("/_authenticated/research/")({
  component: ResearchPage,
});

function ResearchPage() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const list = useResearchList();
  const del = useDeleteResearch();
  const stream = useCreateResearch();

  // When streaming completes, auto-select the new research
  useEffect(() => {
    if (stream.streamStatus === "completed" && stream.researchId) {
      setSelectedId(stream.researchId);
    }
  }, [stream.streamStatus, stream.researchId]);

  const handleNew = () => {
    stream.reset();
    setSelectedId(null);
  };

  const handleSubmit = (input: string, model: "mini" | "pro" | "auto") => {
    stream.start(input, model);
  };

  const handleDelete = (id: string) => {
    del.mutate(id);
    if (selectedId === id) setSelectedId(null);
  };

  // Determine what to show in main area
  const showStreamingReport = stream.streamStatus === "streaming" ||
    (stream.streamStatus === "completed" && !selectedId);

  return (
    <Section spacing="sm">
      <div className="flex" style={{ minHeight: "calc(100vh - 3.5rem)" }}>
        {/* Sidebar */}
        <ResearchSidebar
          items={list.data?.researches ?? []}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onNew={handleNew}
          onDelete={handleDelete}
          isLoading={list.isLoading}
        />

        {/* Main area */}
        <div className="flex-1 overflow-y-auto p-6">
          {!selectedId && stream.streamStatus === "idle" && (
            <ResearchInput onSubmit={handleSubmit} isStreaming={false} />
          )}

          {showStreamingReport && (
            <>
              <ResearchInput onSubmit={handleSubmit} isStreaming={stream.streamStatus === "streaming"} />
              <ResearchReport
                report={stream.report}
                sources={stream.sources}
                isStreaming={stream.streamStatus === "streaming"}
                error={stream.error}
              />
            </>
          )}

          {selectedId && stream.streamStatus !== "streaming" && (
            <ResearchDetailView researchId={selectedId} />
          )}
        </div>
      </div>
    </Section>
  );
}

// 历史详情子组件
function ResearchDetailView({ researchId }: { researchId: string }) {
  const { data, isLoading } = useResearchDetail(researchId);
  if (isLoading) return <Spinner />;
  if (!data) return <EmptyState title="未找到研究" />;
  return (
    <ResearchReport
      report={data.report}
      sources={data.sources ?? []}
      isStreaming={false}
      error={data.error}
    />
  );
}
```

**Step 2: Write the public detail route**

```typescript
// $researchId.tsx — 公开可分享的研究详情
export const Route = createFileRoute("/_authenticated/research/$researchId")({
  component: ResearchDetailPage,
});

function ResearchDetailPage() {
  const { researchId } = Route.useParams();
  const { data, isLoading } = useResearchDetail(researchId);

  if (isLoading) return <Spinner className="mt-20" />;
  if (!data) return <EmptyState title="未找到研究" />;

  return (
    <Section spacing="sm">
      <Container size="prose">
        <ResearchReport
          report={data.report}
          sources={data.sources ?? []}
          isStreaming={false}
          error={data.error}
        />
      </Container>
    </Section>
  );
}
```

**Step 3: Commit**

```bash
git add src/routes/_authenticated/research/
git commit -m "feat: add /research routes (main + shareable detail)"
```

---

### Task 8: Update Navbar with new links

**Files:**
- Modify: `src/components/ui/navigation/navbar.tsx`

**Step 1: Add Face Search and Deep Research to NAV_LINKS**

Import `UserFocus` and `Brain` from `@phosphor-icons/react`.

Update `NAV_LINKS`:
```typescript
const NAV_LINKS = [
  { to: "/discover", label: "Discover", icon: Compass },
  { to: "/profiles", label: "Profiles", icon: Users },
  { to: "/face-search", label: "Face Search", icon: UserFocus },
  { to: "/research", label: "Research", icon: Brain },
] as const;
```

**Step 2: Commit**

```bash
git add src/components/ui/navigation/navbar.tsx
git commit -m "feat: add Face Search & Research links to Navbar"
```

---

### Task 9: Update CLAUDE.md documentation (L1 + L2)

**Files:**
- Modify: `CLAUDE.md` (L1)
- Modify: `src/components/CLAUDE.md`
- Modify: `src/hooks/CLAUDE.md`
- Modify: `src/routes/CLAUDE.md`
- Modify: `src/types/CLAUDE.md`

**Step 1: Update root CLAUDE.md**

- Add `face-search/` and `research/` to components directory listing
- Add `use-face-search` and `use-research` to hooks listing
- Add `_authenticated/face-search` and `_authenticated/research` to routes listing

**Step 2: Update src/components/CLAUDE.md**

Add entries:
- `face-search/`: 人脸搜索组件 (5 文件: upload-panel, search-history, search-progress, result-grid, match-card)
- `research/`: 深度研究组件 (11 文件: research-sidebar, research-input, research-report, report-identity, report-summary, report-block, block-timeline, block-education, block-projects, block-list, source-tag)

**Step 3: Update types/CLAUDE.md, routes/CLAUDE.md**

Add new type descriptions and route descriptions.

**Step 4: Commit**

```bash
git add CLAUDE.md src/components/CLAUDE.md src/hooks/CLAUDE.md src/routes/CLAUDE.md src/types/CLAUDE.md
git commit -m "docs: update CLAUDE.md documentation for face search & deep research"
```

---

### Task 10: Verify build and test

**Step 1: Run TypeScript check**

```bash
npx tsc --noEmit
```

Expected: No type errors.

**Step 2: Run dev server**

```bash
npm run dev
```

Expected: Vite starts, no compilation errors.

**Step 3: Manual verification**

- Navigate to `/face-search` — should see dual-pane layout
- Navigate to `/research` — should see sidebar + input area
- Navbar should show all 4 links
- Upload a test image (JPEG) to face search
- Type a research query and test SSE streaming

**Step 4: Commit any fixes**

```bash
git add -A
git commit -m "fix: resolve build issues from face search & deep research integration"
```
