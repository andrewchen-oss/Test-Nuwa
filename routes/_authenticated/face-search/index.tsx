/**
 * [INPUT]: 依赖 @tanstack/react-router, react, react-i18next 的 useTranslation,
 *          @/hooks/use-face-search (含 useDeleteFaceSearch),
 *          @/hooks/use-mobile-sidebar, @/components/face-search/*, @/components/face-search/match-card 的 isProfileUrl,
 *          @/components/ui (EmptyState, Spinner, GlassPanel, Badge, Dialog*),
 *          @/lib/face-search-cache (IndexedDB 本地图片缓存), @phosphor-icons/react, sonner
 * [OUTPUT]: 对外提供 /_authenticated/face-search/ 路由 (人脸搜索 Bento 页面)
 * [POS]: routes/_authenticated/face-search 的主页, 可折叠侧栏(w-64动画: 上传+历史, 移动端overlay)+顶栏(toggle+选中行动栏: Deep Research模型弹窗+Oracle导航)+状态机驱动结果面板+IndexedDB图片缓存
 * [PROTOCOL]: 变更时更新此头部, 然后检查 CLAUDE.md
 */

import { useState, useEffect, useRef, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useMobileSidebar } from "@/hooks/use-mobile-sidebar";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { Spinner } from "@/components/ui/feedback/spinner";
import {
  GlassPanel,
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui";
import { UploadPanel } from "@/components/face-search/upload-panel";
import { SearchHistory } from "@/components/face-search/search-history";
import { SearchProgress } from "@/components/face-search/search-progress";
import { ResultGrid } from "@/components/face-search/result-grid";
import { isProfileUrl } from "@/components/face-search/match-card";
import {
  useFaceSearchUpload,
  useFaceSearchPoll,
  useFaceSearchHistory,
  useFaceSearchDetail,
  useDeleteFaceSearch,
  useSaveFaceSearchResults,
} from "@/hooks/use-face-search";
import type { FaceSearchMatch } from "@/types/api";
import axios from "axios";
import {
  ImageSquare,
  WarningCircle,
  UploadSimple,
  MagnifyingGlass,
  ListChecks,
  SidebarSimple,
  BookOpenText,
  Warning,
  Lightning,
  Sparkle,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import {
  saveMatchImages,
  loadMatchImages,
  deleteMatchImages,
} from "@/lib/face-search-cache";

export const Route = createFileRoute("/_authenticated/face-search/")({
  component: FaceSearchPage,
});

// ─── 状态机 ──────────────────────────────────────────────────────────────────

type FaceSearchPhase =
  | { phase: "idle" }
  | { phase: "uploading" }
  | { phase: "polling"; searchId: string; historyId: string }
  | { phase: "results"; matches: FaceSearchMatch[]; historyId: string }
  | { phase: "history"; historyId: string }
  | { phase: "error"; message: string };

// ─── 后端存储时剥离 base64 (图片存 IndexedDB, 不走服务端) ─────────────────────

function toStorable(matches: FaceSearchMatch[]) {
  return matches.map(({ base64: _, ...rest }) => rest);
}

// ─── Page ────────────────────────────────────────────────────────────────────

function FaceSearchPage() {
  const { t } = useTranslation();
  const [state, setState] = useState<FaceSearchPhase>({ phase: "idle" });
  const [historyPage, setHistoryPage] = useState(1);
  const { open: sidebarOpen, toggle, close, isMobile } = useMobileSidebar(true);
  const savedRef = useRef(false);

  // ── Hooks ──────────────────────────────────────────────────────────────
  const upload = useFaceSearchUpload();
  const searchId = state.phase === "polling" ? state.searchId : null;
  const poll = useFaceSearchPoll(searchId);
  const history = useFaceSearchHistory(historyPage);
  const historyDetailId = state.phase === "history" ? state.historyId : null;
  const detail = useFaceSearchDetail(historyDetailId);
  const save = useSaveFaceSearchResults();
  const deleteFaceSearch = useDeleteFaceSearch();

  // ── 历史详情 + IndexedDB 图片合并 ───────────────────────────────────────
  const [hydratedMatches, setHydratedMatches] = useState<FaceSearchMatch[] | null>(null);
  useEffect(() => {
    setHydratedMatches(null);
    if (!historyDetailId || !detail.data?.facecheck_results?.length) return;
    const results = detail.data.facecheck_results;
    loadMatchImages(historyDetailId).then((cached) => {
      if (!cached) { setHydratedMatches(results); return; }
      setHydratedMatches(
        results.map((m, i) => (cached[i] ? { ...m, base64: cached[i]! } : m)),
      );
    });
  }, [historyDetailId, detail.data?.facecheck_results]);

  // ── 删除处理 ──────────────────────────────────────────────────────────
  const handleDelete = (id: string) => {
    deleteFaceSearch.mutate(id, {
      onSuccess: () => {
        deleteMatchImages(id);
        if (
          (state.phase === "results" || state.phase === "history") &&
          state.historyId === id
        ) {
          setState({ phase: "idle" });
        }
      },
    });
  };

  // ── 上传处理 ──────────────────────────────────────────────────────────
  const handleUpload = (file: File) => {
    savedRef.current = false;
    setState({ phase: "uploading" });
    if (isMobile) close();
    upload.mutate(file, {
      onSuccess: (data) => {
        setState({
          phase: "polling",
          searchId: data.id_search,
          historyId: data.history_id,
        });
      },
      onError: (err) => {
        const msg = axios.isAxiosError(err) ? err.response?.data?.detail || t("faceSearch.uploadFailed") : t("faceSearch.uploadFailed");
        toast.error(msg);
        setState({ phase: "idle" });
      },
    });
  };

  // ── 轮询状态转换 ──────────────────────────────────────────────────────
  useEffect(() => {
    if (state.phase !== "polling" || !poll.data) return;

    if (poll.data.status === "SUCCESS" && !savedRef.current) {
      savedRef.current = true;
      const matches = (poll.data.data as FaceSearchMatch[]).slice(0, 20);
      setState({ phase: "results", matches, historyId: state.historyId });
      // 图片存本地 IndexedDB, 后端只存 url/score (零存储成本)
      saveMatchImages(state.historyId, matches.map((m) => m.base64));
      save.mutate(
        { historyId: state.historyId, results: toStorable(matches) as FaceSearchMatch[] },
        { onError: () => toast.error(t("faceSearch.saveFailed")) },
      );
    } else if (poll.data.status === "FAILED") {
      const errMsg = String(poll.data.data);
      toast.error(errMsg || t("faceSearch.searchFailed"));
      setState({ phase: "error", message: errMsg });
    }
  }, [poll.data, state.phase, state.phase === "polling" ? state.historyId : null]);

  // ── 历史选择 ──────────────────────────────────────────────────────────
  const handleHistorySelect = (id: string) => {
    if (state.phase === "results" && state.historyId === id) return;
    setState({ phase: "history", historyId: id });
    if (isMobile) close();
  };

  const activeHistoryId =
    state.phase === "results" || state.phase === "history"
      ? state.historyId
      : null;

  // ── 卡片选择态 ────────────────────────────────────────────────────────
  const navigate = useNavigate();
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [modelDialogOpen, setModelDialogOpen] = useState(false);

  // 切换搜索结果时清空选择
  useEffect(() => { setSelected(new Set()); }, [activeHistoryId]);

  const toggleSelection = useCallback((idx: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(idx) ? next.delete(idx) : next.add(idx);
      return next;
    });
  }, []);

  // ── 当前可见的 matches ───────────────────────────────────────────────
  const visibleMatches: FaceSearchMatch[] =
    state.phase === "results" ? state.matches
    : state.phase === "history" && hydratedMatches ? hydratedMatches
    : [];

  const selectedMatches = [...selected]
    .sort((a, b) => a - b)
    .map((i) => visibleMatches[i])
    .filter(Boolean);

  // ── Prompt 构建 ────────────────────────────────────────────────────────
  function buildMatchLine(m: FaceSearchMatch, i: number) {
    const reliable = isProfileUrl(m.url);
    return `${i + 1}. ${m.url} (相似度 ${Math.round(m.score)}%${reliable ? "" : ", 非个人主页, 可能不准确"})`;
  }

  function buildResearchPrompt() {
    const lines = selectedMatches.map(buildMatchLine);
    return [
      "Investigate the person found at these URLs from a face search:",
      ...lines,
      "",
      "Research their identity, background, career, and online presence.",
      "Cross-reference all sources to build a comprehensive profile.",
    ].join("\n");
  }

  // ── 行动处理 ──────────────────────────────────────────────────────────
  const handleResearch = () => {
    setModelDialogOpen(false);
    navigate({
      to: "/research",
      search: { q: buildResearchPrompt(), autostart: "1", model: "mini" },
    });
  };

  const unreliableCount = selectedMatches.filter(
    (m) => !isProfileUrl(m.url),
  ).length;

  // ── 右栏渲染 ──────────────────────────────────────────────────────────
  function renderMainPanel() {
    switch (state.phase) {
      case "idle":
        return <FaceSearchWelcome onUpload={handleUpload} />;

      case "uploading":
        return (
          <div className="flex h-full flex-col items-center justify-center gap-4">
            <Spinner size="lg" />
            <p className="text-sm text-[--nuwa-fg-muted]">{t("faceSearch.detecting")}</p>
          </div>
        );

      case "polling":
        return (
          <div className="flex h-full items-center justify-center">
            <SearchProgress progress={poll.data?.progress} />
          </div>
        );

      case "results":
        return (
          <div className="h-full overflow-y-auto p-3 md:p-5">
            <ResultGrid
              matches={state.matches}
              selected={selected}
              onToggle={toggleSelection}
            />
          </div>
        );

      case "history":
        if (detail.isLoading || (detail.data?.facecheck_results?.length && !hydratedMatches)) {
          return (
            <div className="flex h-full items-center justify-center">
              <Spinner size="lg" />
            </div>
          );
        }
        if (!hydratedMatches?.length) {
          return (
            <div className="flex h-full items-center justify-center">
              <EmptyState
                icon={ImageSquare}
                title={t("faceSearch.noSavedResults")}
                description={t("faceSearch.noSavedResultsDesc")}
              />
            </div>
          );
        }
        return (
          <div className="h-full overflow-y-auto p-3 md:p-5">
            <ResultGrid
              matches={hydratedMatches}
              selected={selected}
              onToggle={toggleSelection}
            />
          </div>
        );

      case "error":
        return (
          <div className="flex h-full items-center justify-center">
            <EmptyState
              icon={WarningCircle}
              title={t("faceSearch.searchFailed")}
              description={state.message}
              action={
                <button
                  className="text-sm text-[--nuwa-accent] hover:underline"
                  onClick={() => setState({ phase: "idle" })}
                >
                  {t("common.retry")}
                </button>
              }
            />
          </div>
        );
    }
  }

  return (
    <div className="flex h-full">
      {/* ── 左栏: 可折叠 Bento 盒子 ───────────────────────────────────── */}
      {/* Desktop sidebar (push mode) */}
      {!isMobile && (
        <div
          className={cn(
            "shrink-0 overflow-hidden transition-[width,margin] duration-300",
            sidebarOpen ? "w-64 mr-4" : "w-0 mr-0",
          )}
        >
          <div className="flex w-64 min-w-64 h-full flex-col gap-4">
            {/* ── 上传盒子 ─────────────────────────────────────────────── */}
            <UploadPanel
              onUpload={handleUpload}
              isUploading={state.phase === "uploading"}
              className="shrink-0 border-[--nuwa-border] bg-[--nuwa-bg-elevated]"
            />

            {/* ── 历史盒子 ─────────────────────────────────────────────── */}
            <div className="flex min-h-0 flex-1 flex-col border border-[--nuwa-border] bg-[--nuwa-bg-elevated]">
              <div className="shrink-0 flex items-center border-b border-[--nuwa-border] px-4 py-3">
                <h3 className="text-xs font-medium tracking-wide text-[--nuwa-fg-muted] uppercase">
                  {t("faceSearch.searchHistory")}
                </h3>
              </div>
              <div className="flex-1 overflow-y-auto p-2">
                <SearchHistory
                  items={history.data?.data ?? []}
                  selectedId={activeHistoryId}
                  onSelect={handleHistorySelect}
                  onDelete={handleDelete}
                  page={historyPage}
                  totalPages={history.data?.pagination?.total_pages ?? 1}
                  onPageChange={setHistoryPage}
                  isLoading={history.isLoading}
                />
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Mobile sidebar (overlay mode) */}
      {isMobile && sidebarOpen && (
        <>
          <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]" onClick={close} />
          <div className="fixed inset-y-0 left-0 z-50 w-72 border-r border-[--nuwa-border] shadow-2xl" style={{ backgroundColor: "var(--nuwa-bg-elevated)" }}>
            <div className="flex w-72 min-w-72 h-full flex-col gap-4 p-4">
              {/* ── 上传盒子 ─────────────────────────────────────────────── */}
              <UploadPanel
                onUpload={handleUpload}
                isUploading={state.phase === "uploading"}
                className="shrink-0 border-[--nuwa-border]"
              />

              {/* ── 历史盒子 ─────────────────────────────────────────────── */}
              <div className="flex min-h-0 flex-1 flex-col border border-[--nuwa-border]">
                <div className="shrink-0 flex items-center border-b border-[--nuwa-border] px-4 py-3">
                  <h3 className="text-xs font-medium tracking-wide text-[--nuwa-fg-muted] uppercase">
                    {t("faceSearch.searchHistory")}
                  </h3>
                </div>
                <div className="flex-1 overflow-y-auto p-2">
                  <SearchHistory
                    items={history.data?.data ?? []}
                    selectedId={activeHistoryId}
                    onSelect={handleHistorySelect}
                    onDelete={handleDelete}
                    page={historyPage}
                    totalPages={history.data?.pagination?.total_pages ?? 1}
                    onPageChange={setHistoryPage}
                    isLoading={history.isLoading}
                  />
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ── 右栏: 主 Bento 盒子 ───────────────────────────────────────── */}
      <div className="min-h-0 flex-1 flex flex-col border border-[--nuwa-border] bg-[--nuwa-bg-elevated]">
        {/* ── 顶栏: toggle + 行动栏 ─────────────────────────────────── */}
        <div className="shrink-0 flex flex-wrap items-center gap-2 px-3 py-2 md:px-4 md:py-3">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={toggle}
            title={sidebarOpen ? t("sidebar.collapse") : t("sidebar.expand")}
          >
            <SidebarSimple size={18} weight="light" />
          </Button>
          {!sidebarOpen && (
            <Button variant="ghost" size="sm" onClick={toggle} className="hidden md:inline-flex">
              <UploadSimple size={14} />
              {t("faceSearch.uploadImage")}
            </Button>
          )}

          {/* ── 匹配计数 + 提示 ────────────────────────────────────────── */}
          {visibleMatches.length > 0 && (
            <>
              <div className="mx-1 h-5 w-px bg-[--nuwa-border]" />
              <Badge variant="secondary">{t("faceSearch.matchCount", { count: visibleMatches.length })}</Badge>
              {selected.size === 0 && (
                <span className="hidden md:inline text-xs text-[--nuwa-fg-subtle]">{t("faceSearch.selectHint")}</span>
              )}
            </>
          )}

          {/* ── 选中行动栏 ─────────────────────────────────────────────── */}
          {selected.size > 0 && (
            <>
              <div className="mx-1 h-5 w-px bg-[--nuwa-border]" />
              <Badge variant="secondary">{t("faceSearch.selectedCount", { count: selected.size })}</Badge>

              {unreliableCount > 0 && (
                <span className="flex items-center gap-1 text-xs text-amber-500">
                  <Warning size={14} weight="fill" />
                  {t("faceSearch.unreliableCount", { count: unreliableCount })}
                </span>
              )}

              <div className="ml-auto flex items-center gap-1.5">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setModelDialogOpen(true)}
                >
                  <BookOpenText size={16} weight="light" />
                  {t("reason.deep_research")}
                </Button>
              </div>
            </>
          )}
        </div>

        {/* ── 主内容 ─────────────────────────────────────────────────── */}
        <div className="min-h-0 flex-1 overflow-y-auto">
          {renderMainPanel()}
        </div>
      </div>

      {/* ── 模型选择弹窗 ──────────────────────────────────────────────── */}
      <Dialog open={modelDialogOpen} onOpenChange={setModelDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{t("faceSearch.modelDialog.title")}</DialogTitle>
            <DialogDescription>
              {t("faceSearch.modelDialog.desc")}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3 pt-2">
            <button
              type="button"
              className="flex items-center gap-3 border border-[--nuwa-border] p-4 text-left transition-colors hover:bg-accent/10 cursor-pointer"
              onClick={handleResearch}
            >
              <Lightning size={20} className="shrink-0 text-[--nuwa-fg-muted]" />
              <div>
                <p className="text-sm font-medium text-[--nuwa-fg]">{t("faceSearch.model.mini")}</p>
                <p className="text-xs text-[--nuwa-fg-muted]">{t("faceSearch.model.miniDesc")}</p>
              </div>
            </button>
            <button
              type="button"
              className="flex items-center gap-3 border border-[--nuwa-border] p-4 text-left transition-colors hover:bg-accent/10 cursor-pointer"
              onClick={() => {
                setModelDialogOpen(false);
                navigate({
                  to: "/research",
                  search: { q: buildResearchPrompt(), autostart: "1", model: "pro" },
                });
              }}
            >
              <Sparkle size={20} className="shrink-0 text-[--nuwa-accent]" />
              <div>
                <p className="text-sm font-medium text-[--nuwa-fg]">{t("faceSearch.model.pro")}</p>
                <p className="text-xs text-[--nuwa-fg-muted]">{t("faceSearch.model.proDesc")}</p>
              </div>
              <Badge variant="secondary" className="ml-auto text-[10px] shrink-0">
                3 Credits
              </Badge>
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─── 欢迎引导面板 ────────────────────────────────────────────────────────────

function FaceSearchWelcome({ onUpload }: { onUpload?: (file: File) => void }) {
  const { t } = useTranslation();
  const fileRef = useRef<HTMLInputElement>(null);

  const steps = [
    {
      icon: UploadSimple,
      titleKey: "faceSearch.steps.upload.title",
      descKey: "faceSearch.steps.upload.desc",
    },
    {
      icon: MagnifyingGlass,
      titleKey: "faceSearch.steps.scan.title",
      descKey: "faceSearch.steps.scan.desc",
    },
    {
      icon: ListChecks,
      titleKey: "faceSearch.steps.results.title",
      descKey: "faceSearch.steps.results.desc",
    },
  ];

  return (
    <div className="flex flex-col items-center px-4 md:px-8 py-4 md:min-h-full md:justify-center md:py-8">
      {/* ── 桌面: icon + title + desc (移动端隐藏) ────────────────── */}
      <ImageSquare size={48} weight="thin" className="hidden md:block text-[--nuwa-fg-subtle]" />
      <h2 className="hidden md:block mt-4 text-xl font-semibold text-[--nuwa-fg]">
        {t("faceSearch.title")}
      </h2>
      <p className="hidden md:block mt-2 text-sm text-[--nuwa-fg-muted] text-center max-w-lg">
        {t("faceSearch.description")}
      </p>

      {/* ── 移动端: 突出上传区 (桌面隐藏) ─────────────────────────── */}
      {onUpload && (
        <>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onUpload(f);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex md:hidden flex-col items-center justify-center gap-2 w-full max-w-[200px] aspect-square mb-8 border-2 border-dashed border-[--nuwa-border] active:border-[--nuwa-accent] transition-colors cursor-pointer"
          >
            <div className="flex size-10 items-center justify-center border border-[--nuwa-fg-subtle]/30">
              <UploadSimple size={20} className="text-[--nuwa-fg-muted]" />
            </div>
            <p className="text-sm font-medium text-[--nuwa-fg]">
              {t("faceSearch.steps.upload.title")}
            </p>
            <p className="text-[11px] text-[--nuwa-fg-muted]">
              {t("faceSearch.tips.format")}
            </p>
          </button>
        </>
      )}

      {/* ── 步骤卡片: 移动端横排紧凑, 桌面端原版垂直 ────────────── */}
      <div className="md:mt-8 grid grid-cols-1 sm:grid-cols-3 gap-2 md:gap-4 w-full max-w-2xl">
        {steps.map((step, i) => (
          <GlassPanel key={step.titleKey} className="md:text-center">
            <div className="flex items-center gap-3 md:flex-col md:items-center md:gap-3">
              <div className="flex size-8 md:size-10 shrink-0 items-center justify-center border border-[--nuwa-border] bg-[--nuwa-bg-subtle]">
                <step.icon size={18} className="text-[--nuwa-fg-muted]" />
              </div>
              <div>
                <p className="text-[10px] text-[--nuwa-fg-subtle] uppercase tracking-wider">
                  Step {i + 1}
                </p>
                <h3 className="mt-0.5 md:mt-1 text-xs md:text-sm font-medium text-[--nuwa-fg]">
                  {t(step.titleKey)}
                </h3>
              </div>
              <p className="hidden md:block text-xs text-[--nuwa-fg-muted] leading-relaxed">
                {t(step.descKey)}
              </p>
            </div>
          </GlassPanel>
        ))}
      </div>

      {/* ── 使用提示 ────────────────────────────────────────────────── */}
      <div className="mt-4 md:mt-8 text-[11px] md:text-xs text-[--nuwa-fg-subtle] text-center max-w-md space-y-0.5 md:space-y-1">
        <p>{t("faceSearch.tips.bestPhoto")}</p>
        <p>{t("faceSearch.tips.format")}</p>
      </div>
    </div>
  );
}
