/**
 * [INPUT]: 依赖 @tanstack/react-router, react, @/hooks/use-research (含 useThumbsUp),
 *          @/hooks/use-mobile-sidebar, @/components/research/* (含 ResearchFeedback),
 *          @/components/ui (Spinner, EmptyState, GlassPanel), @phosphor-icons/react
 * [OUTPUT]: 对外提供 /_authenticated/research/ 路由 (深度研究主页面, mini/pro + 缓存复用 + 反馈)
 * [POS]: routes/_authenticated/research 的主页, 可折叠侧栏+输入区+流式报告+缓存反馈, URL ?id= 同步选中态
 * [PROTOCOL]: 变更时更新此头部, 然后检查 CLAUDE.md
 */

import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useMobileSidebar } from "@/hooks/use-mobile-sidebar";
import { cn } from "@/lib/utils";
import { Spinner } from "@/components/ui/feedback/spinner";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { GlassPanel } from "@/components/ui";
import { ResearchSidebar } from "@/components/research/research-sidebar";
import { ResearchInput } from "@/components/research/research-input";
import { ResearchReportView } from "@/components/research/research-report";
import {
  useResearchList,
  useResearchDetail,
  useDeleteResearch,
  useCreateResearch,
  useThumbsUp,
} from "@/hooks/use-research";
import { ResearchFeedback } from "@/components/research/research-feedback";
import {
  BookOpenText,
  UserCircle,
  Buildings,
  MagnifyingGlass,
  ArrowRight,
  Plus,
  SidebarSimple,
} from "@phosphor-icons/react";

// ── 路由定义 (search params: ?id=xxx) ────────────────────────────────────────

interface ResearchSearch {
  id?: string;
  q?: string;
  autostart?: string;
  model?: "mini" | "pro";
}

export const Route = createFileRoute("/_authenticated/research/")({
  validateSearch: (search: Record<string, unknown>): ResearchSearch => ({
    id: typeof search.id === "string" ? search.id : undefined,
    q: typeof search.q === "string" ? search.q : undefined,
    autostart: typeof search.autostart === "string" ? search.autostart : undefined,
    model: search.model === "pro" ? "pro" : "mini",
  }),
  component: ResearchPage,
});

// ── 建议卡片 ─────────────────────────────────────────────────────────────────

const SUGGESTIONS = [
  { icon: UserCircle, titleKey: "research.suggest.person", descKey: "research.suggest.personDesc", query: "Vitalik Buterin, Ethereum co-founder" },
  { icon: Buildings, titleKey: "research.suggest.industry", descKey: "research.suggest.industryDesc", query: "Sam Altman, CEO of OpenAI" },
  { icon: MagnifyingGlass, titleKey: "research.suggest.social", descKey: "research.suggest.socialDesc", query: "0xajc nuwa.world founder" },
];

// ─── Page ────────────────────────────────────────────────────────────────────

function ResearchPage() {
  const { t } = useTranslation();
  const { id: selectedId, q: urlPrefill, autostart, model: urlModel } = Route.useSearch();
  const navigate = useNavigate();
  const { open: sidebarOpen, toggle, close, isMobile } = useMobileSidebar(true);
  const list = useResearchList();
  const del = useDeleteResearch();
  const stream = useCreateResearch();
  const thumbsUp = useThumbsUp();
  const { data: detailData, isLoading: detailLoading } = useResearchDetail(selectedId ?? null);

  const setSelectedId = (id: string | null) => {
    navigate({
      to: "/research",
      search: id ? { id } : {},
      replace: true,
    });
  };

  const handleNew = () => {
    stream.reset();
    setSelectedId(null);
    if (isMobile) close();
  };

  const handleSubmit = (input: string, model: "mini" | "pro" = "mini") => {
    setSelectedId(null);
    stream.start(input, model);
  };

  const [prefill, setPrefill] = useState("");
  const autoStartedRef = useRef(false);

  // ── URL ?q= 预填 / ?autostart=1 自动开始 (从 Face Search 跳转) ──
  useEffect(() => {
    if (!urlPrefill) return;
    if (autostart === "1" && !autoStartedRef.current && stream.streamStatus === "idle") {
      autoStartedRef.current = true;
      navigate({ to: "/research", search: {}, replace: true });
      stream.start(urlPrefill, urlModel ?? "mini");
    } else if (autostart !== "1") {
      setPrefill(urlPrefill);
      navigate({ to: "/research", search: selectedId ? { id: selectedId } : {}, replace: true });
    }
  }, [urlPrefill, autostart]);

  const handleSuggest = (query: string) => {
    setPrefill(query);
  };

  const handleDelete = (id: string) => {
    del.mutate(id);
    if (selectedId === id) setSelectedId(null);
  };

  // 判断主区域显示内容
  const isStreaming = stream.streamStatus === "streaming";
  const hasStreamResult =
    stream.streamStatus === "completed" || stream.streamStatus === "error";
  const showStream = isStreaming || (hasStreamResult && !selectedId);
  const showInputBar =
    (stream.streamStatus === "idle" || isStreaming) && !selectedId;
  const showWelcome =
    !selectedId && stream.streamStatus === "idle" && !list.isLoading;

  return (
    <div className="flex h-full">
      {/* ── 侧边栏 ──────────────────────────────────────────────── */}
      {/* Desktop sidebar (push mode) */}
      {!isMobile && (
        <div
          className={cn(
            "shrink-0 overflow-hidden transition-[width,margin] duration-300",
            sidebarOpen ? "w-64 mr-4" : "w-0 mr-0",
          )}
        >
          <div className="w-64 min-w-64 h-full border border-[--nuwa-border] bg-[--nuwa-bg-elevated]">
            <ResearchSidebar
              items={list.data?.researches ?? []}
              selectedId={selectedId ?? null}
              onSelect={(id) => {
                stream.reset();
                setSelectedId(id);
                if (isMobile) close();
              }}
              onNew={handleNew}
              onDelete={handleDelete}
              isLoading={list.isLoading}
            />
          </div>
        </div>
      )}
      {/* Mobile sidebar (overlay mode) */}
      {isMobile && sidebarOpen && (
        <>
          <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]" onClick={close} />
          <div className="fixed inset-y-0 left-0 z-50 w-72 border-r border-[--nuwa-border] shadow-2xl" style={{ backgroundColor: "var(--nuwa-bg-elevated)" }}>
            <div className="w-72 min-w-72 h-full">
              <ResearchSidebar
                items={list.data?.researches ?? []}
                selectedId={selectedId ?? null}
                onSelect={(id) => {
                  stream.reset();
                  setSelectedId(id);
                  close();
                }}
                onNew={handleNew}
                onDelete={handleDelete}
                isLoading={list.isLoading}
              />
            </div>
          </div>
        </>
      )}

      {/* ── 主内容盒子 ──────────────────────────────────────────── */}
      <div className="min-h-0 flex-1 flex flex-col border border-[--nuwa-border] bg-[--nuwa-bg-elevated] overflow-hidden">
        {/* ── 输入模式: 顶部固定输入栏 ──────────────────────── */}
        {showInputBar && (
          <div className="shrink-0 px-4 py-3">
            <ResearchInput
              onSubmit={handleSubmit}
              isStreaming={isStreaming}
              prefill={prefill}
              compact
              leading={
                <button
                  type="button"
                  onClick={toggle}
                  className="shrink-0 flex items-center justify-center w-9 h-9 border border-[--nuwa-border] text-[--nuwa-fg-muted] hover:bg-accent hover:text-white hover:border-accent transition-colors cursor-pointer"
                  title={sidebarOpen ? t("research.collapseSidebar") : t("research.expandSidebar")}
                >
                  <SidebarSimple size={16} />
                </button>
              }
            />
          </div>
        )}

        {/* ── 非输入模式: toggle + 新建 + 反馈 ────────── */}
        {!showInputBar && (
          <div className="shrink-0 flex flex-wrap items-center gap-2 px-4 py-3">
            <button
              type="button"
              onClick={toggle}
              className="shrink-0 flex items-center justify-center w-9 h-9 border border-[--nuwa-border] text-[--nuwa-fg-muted] hover:bg-accent hover:text-white hover:border-accent transition-colors cursor-pointer"
              title={sidebarOpen ? t("research.collapseSidebar") : t("research.expandSidebar")}
            >
              <SidebarSimple size={16} />
            </button>
            {!sidebarOpen && (
              <button
                type="button"
                onClick={handleNew}
                className="shrink-0 flex items-center gap-1.5 h-9 px-3 border border-[--nuwa-border] text-xs text-[--nuwa-fg-muted] hover:bg-accent hover:text-white hover:border-accent transition-colors cursor-pointer"
              >
                <Plus size={14} />
                {t("research.new")}
              </button>
            )}
            <div className="flex-1 min-w-4" />
            <ResearchFeedback
              researchId={showStream ? stream.researchId : (selectedId ?? null)}
              isCached={showStream ? stream.isCached : (detailData?.is_cached ?? false)}
              isStreaming={isStreaming}
              isThumbedUp={!showStream && (detailData?.is_thumbed_up ?? false)}
              hasError={showStream ? !!stream.error : (detailData?.status === "failed")}
              isLoading={!showStream && !!selectedId && detailLoading}
              onRefresh={(id) => {
                setSelectedId(null);
                stream.refresh(id);
              }}
              onThumbsUp={(id) => thumbsUp.mutate(id)}
            />
          </div>
        )}

        {/* 可滚动内容区 */}
        <div className="flex-1 overflow-y-auto p-3 md:p-5 space-y-3 md:space-y-4">
          {showStream && (
            <ResearchReportView
              report={stream.report}
              sources={stream.sources}
              isStreaming={isStreaming}
              error={stream.error}
              steps={stream.steps}
              startTime={stream.streamStartTime}
              researchId={stream.researchId}
              isCached={stream.isCached}
            />
          )}

          {selectedId && !isStreaming && (
            <ResearchDetailView researchId={selectedId} />
          )}

          {showWelcome && (
            <ResearchWelcome onSuggest={handleSuggest} />
          )}
        </div>
      </div>
    </div>
  );
}

// ─── 欢迎引导面板 ────────────────────────────────────────────────────────────

function ResearchWelcome({ onSuggest }: { onSuggest: (query: string) => void }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center py-4 md:min-h-full md:justify-center md:py-8">
      {/* ── 标题 ────────────────────────────────────────────────────── */}
      <BookOpenText size={48} weight="thin" className="hidden md:block text-[--nuwa-fg-subtle]" />
      <h2 className="hidden md:block mt-4 text-xl font-semibold text-[--nuwa-fg]">
        {t("research.title")}
      </h2>
      <p className="hidden md:block mt-2 text-sm text-[--nuwa-fg-muted] text-center max-w-lg">
        {t("research.subtitle")}
      </p>

      {/* ── 建议卡片 ────────────────────────────────────────────────── */}
      <div className="md:mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-2xl">
        {SUGGESTIONS.map((s) => (
          <button
            key={s.titleKey}
            onClick={() => onSuggest(s.query)}
            className="group text-left"
          >
            <GlassPanel className="h-full transition-colors group-hover:border-[--nuwa-accent]">
              <s.icon
                size={24}
                className="text-[--nuwa-fg-muted] group-hover:text-[--nuwa-accent] transition-colors"
              />
              <h3 className="mt-3 text-sm font-medium text-[--nuwa-fg]">
                {t(s.titleKey)}
              </h3>
              <p className="mt-1 text-xs text-[--nuwa-fg-muted] leading-relaxed">
                {t(s.descKey)}
              </p>
              <div className="mt-3 flex items-center gap-1 text-xs text-[--nuwa-fg-subtle]">
                <span className="italic truncate">"{s.query}"</span>
                <ArrowRight
                  size={12}
                  className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                />
              </div>
            </GlassPanel>
          </button>
        ))}
      </div>

      {/* ── 使用提示 ────────────────────────────────────────────────── */}
      <p className="md:hidden mt-4 text-xs text-[--nuwa-fg-subtle] text-center">
        {t("research.hintShort")}
      </p>
      <div className="hidden md:block mt-8 text-xs text-[--nuwa-fg-subtle] text-center max-w-md space-y-1">
        <p>{t("research.inputHint")}</p>
        <p>{t("research.miniHint")}</p>
      </div>
    </div>
  );
}

// ─── 历史详情子组件 ─────────────────────────────────────────────────────────

function ResearchDetailView({ researchId }: { researchId: string }) {
  const { t } = useTranslation();
  const { data, isLoading } = useResearchDetail(researchId);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!data) {
    return <EmptyState title={t("research.notFound")} />;
  }

  // ── in_progress 超过 5 分钟视为卡死 ──────────────────────────
  const isStuck =
    data.status === "in_progress" &&
    data.created_at &&
    Date.now() - new Date(data.created_at).getTime() > 5 * 60 * 1000;

  return (
    <ResearchReportView
      report={data.report}
      sources={data.sources ?? []}
      isStreaming={false}
      error={isStuck ? "RESEARCH_FAILED" : data.error}
      researchId={researchId}
      isCached={data.is_cached}
    />
  );
}
