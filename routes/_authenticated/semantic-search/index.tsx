/**
 * [INPUT]: 依赖 @tanstack/react-router, react, @/hooks/use-semantic-search,
 *          @/hooks/use-mobile-sidebar, @/components/semantic-search (SearchSidebar, SearchResultsList),
 *          @/components/ui (Button, Input, Badge, Select, Spinner, GlassPanel),
 *          @phosphor-icons/react, sonner, react-i18next 的 useTranslation
 * [OUTPUT]: 对外提供 /_authenticated/semantic-search/ 路由 (语义搜索页面)
 * [POS]: routes/_authenticated/semantic-search 的主页, 可折叠侧栏(w-64动画, 移动端overlay)+统一顶栏(toggle始终可见)+搜索+Happenstance风格卡片结果+auto-enrich+逐人AI总结+历史恢复loaded_pages
 * [PROTOCOL]: 变更时更新此头部, 然后检查 CLAUDE.md
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMobileSidebar } from "@/hooks/use-mobile-sidebar";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { GlassPanel } from "@/components/ui";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/feedback/spinner";
import { SearchResultsList } from "@/components/semantic-search/search-results-list";
import type { EnrichStatus } from "@/components/semantic-search/person-result-card";
import { SearchSidebar } from "@/components/semantic-search/search-sidebar";
import {
  useSearchPeople,
  useCheckExisting,
  useQuickImport,
  useSearchHistory,
  useDeleteSearchHistory,
} from "@/hooks/use-semantic-search";
import type { ApolloPersonResult, PeopleSearchRequest, SearchHistoryItem, ProfileOut } from "@/types/api";
import { api } from "@/lib/api";
import {
  MagnifyingGlass,
  Sliders,
  X,
  Compass,
  UsersFour,
  Buildings,
  Plus,
  SidebarSimple,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";

type SearchPageSearch = { historyId?: string };

export const Route = createFileRoute("/_authenticated/semantic-search/")({
  validateSearch: (search: Record<string, unknown>): SearchPageSearch => ({
    historyId: typeof search.historyId === "string" ? search.historyId : undefined,
  }),
  component: SemanticSearchPage,
});

// ─── 常量 ────────────────────────────────────────────────────────────────────

const SENIORITY_OPTIONS = [
  { value: "c_suite", label: "C-Suite" },
  { value: "vp", label: "VP" },
  { value: "director", label: "Director" },
  { value: "manager", label: "Manager" },
  { value: "senior", label: "Senior" },
  { value: "entry", label: "Entry" },
];

const SUGGESTIONS = [
  {
    icon: Compass,
    titleKey: "semanticSearch.suggestion.aiExec" as const,
    query: "CTO or VP Engineering at AI startups in San Francisco",
  },
  {
    icon: UsersFour,
    titleKey: "semanticSearch.suggestion.investor" as const,
    query: "Partner or Managing Director at venture capital firms",
  },
  {
    icon: Buildings,
    titleKey: "semanticSearch.suggestion.bigTech" as const,
    query: "Engineering Director at google.com, meta.com, apple.com",
  },
];

// ─── Semantic Search Page ────────────────────────────────────────────────────

function SemanticSearchPage() {
  const { t } = useTranslation();
  const { historyId: urlHistoryId } = Route.useSearch();
  // ── 主搜索框 ────────────────────────────────────────────────────────────
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  // ── 高级过滤 (折叠) ────────────────────────────────────────────────────
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [advTitles, setAdvTitles] = useState("");
  const [advLocations, setAdvLocations] = useState("");
  const [advDomains, setAdvDomains] = useState("");
  const [advSeniority, setAdvSeniority] = useState("");

  // ── 搜索触发 ────────────────────────────────────────────────────────────
  const [searchParams, setSearchParams] = useState<PeopleSearchRequest | null>(null);
  const [searchEnabled, setSearchEnabled] = useState(false);

  // ── 累积结果 (Load More 模式) ────────────────────────────────────────────
  const [allResults, setAllResults] = useState<ApolloPersonResult[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const searchVersionRef = useRef(0);

  // ── Enrich 管道: 统一管理 Hub 查重 + 导入 + Profile 拉取 ──────────────────
  const [existingMap, setExistingMap] = useState<Record<string, string>>({});
  const [enrichStatusMap, setEnrichStatusMap] = useState<Map<string, EnrichStatus>>(new Map());
  const [enrichedProfiles, setEnrichedProfiles] = useState<Map<string, ProfileOut>>(new Map());
  const [keywordMatchMap, setKeywordMatchMap] = useState<Map<string, boolean>>(new Map());
  const parsedDimensionsRef = useRef<Record<string, unknown> | null>(null);
  const processedRef = useRef<Set<string>>(new Set());
  const historyIdRef = useRef<string | null>(null);
  const checkExisting = useCheckExisting();
  const quickImport = useQuickImport();

  // ── 行点击: 跳转 ──────────────────────────────────────────────────────────
  const navigate = useNavigate();

  // ── 侧栏折叠 ────────────────────────────────────────────────────────────
  const { open: sidebarOpen, toggle, close, isMobile } = useMobileSidebar(true);

  // ── 历史侧栏 ────────────────────────────────────────────────────────────
  const [selectedHistoryId, setSelectedHistoryId] = useState<string | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);
  const history = useSearchHistory(1);
  const deleteHistory = useDeleteSearchHistory();

  // ── 构建搜索参数 (historyIdRef 避免 state 延迟) ────────────────────────
  const buildParams = useCallback(
    (p: number): PeopleSearchRequest => {
      const params: PeopleSearchRequest = { page: p, per_page: 5 };
      if (query.trim()) params.raw_query = query.trim();
      if (advTitles.trim()) {
        params.person_titles = advTitles.split(",").map((s) => s.trim());
        params.include_similar_titles = true;
      }
      if (advLocations.trim()) {
        params.person_locations = advLocations.split(",").map((s) => s.trim());
      }
      if (advDomains.trim()) {
        params.q_organization_domains_list = advDomains.split(",").map((s) => s.trim());
      }
      if (advSeniority && advSeniority !== "all") {
        params.person_seniorities = [advSeniority];
      }
      if (historyIdRef.current) params.history_id = historyIdRef.current;
      return params;
    },
    [query, advTitles, advLocations, advDomains, advSeniority],
  );

  // ── 新搜索: 清空累积, 从第 1 页开始 ──────────────────────────────────────
  const triggerSearch = useCallback(() => {
    if (!query.trim() && !advTitles && !advLocations && !advDomains) return;
    searchVersionRef.current += 1;
    setPage(1);
    setAllResults([]);
    setExistingMap({});
    setEnrichStatusMap(new Map());
    setEnrichedProfiles(new Map());
    setKeywordMatchMap(new Map());
    parsedDimensionsRef.current = null;
    processedRef.current = new Set();
    setHasMore(false);
    setSearchParams(buildParams(1));
    setSearchEnabled(true);
  }, [query, advTitles, advLocations, advDomains, buildParams]);

  const handleSearch = () => {
    setSelectedHistoryId(null);
    historyIdRef.current = null;
    triggerSearch();
  };

  // ── 加载更多 ──────────────────────────────────────────────────────────────
  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    setSearchParams(buildParams(nextPage));
  };

  // ── 查询 ────────────────────────────────────────────────────────────────
  const { data, isLoading, isFetching, error } = useSearchPeople(
    searchParams ?? { page: 1 },
    searchEnabled && !!searchParams,
  );

  useEffect(() => {
    if (error) toast.error(t("semanticSearch.searchFailed"));
  }, [error]);

  // ── 数据到达 -> 累积结果 + 缓存 parsedDimensions + 同步 historyId ──────
  useEffect(() => {
    if (!data) return;
    setHasMore(data.has_more);
    if (data.page === 1 && data.parsed_dimensions) {
      parsedDimensionsRef.current = data.parsed_dimensions;
    }
    if (data.page === 1) {
      setAllResults(data.people);
      if (data.history_id) {
        setSelectedHistoryId(data.history_id);
        historyIdRef.current = data.history_id;
        navigate({ to: "/semantic-search", search: { historyId: data.history_id }, replace: true });
      }
    } else {
      setAllResults((prev) => [...prev, ...data.people]);
    }
  }, [data]);

  // ── 合并 already_in_hub 标记 (apollo_id 为主键) ──────────────────────────
  const people: ApolloPersonResult[] = useMemo(() => {
    return allResults.map((p) => ({
      ...p,
      already_in_hub: !!(existingMap[p.apollo_id] || (p.linkedin_url && existingMap[p.linkedin_url])),
    }));
  }, [allResults, existingMap]);

  // ── 统一管道: 基于 allResults 变化触发 (搜索到达 + 缓存恢复均适用)
  // 每个 apollo_id 只处理一次 (processedRef 防重)
  useEffect(() => {
    if (allResults.length === 0) return;

    const batch = allResults.filter((p) => !processedRef.current.has(p.apollo_id));
    if (batch.length === 0) return;
    for (const p of batch) processedRef.current.add(p.apollo_id);

    const searchQuery = query.trim() || [advTitles, advLocations, advDomains].filter(Boolean).join(", ");

    // ── 批量 AI 总结 (管道完成后一次性调用, 减少 LLM 请求数) ─────────
    const batchSummary = async (pairs: Array<{ apolloId: string; profileId: string }>) => {
      if (!searchQuery || !pairs.length) return;
      try {
        const { data: resp } = await api.post<{
          summaries: Record<string, string>;
          keyword_matches: Record<string, boolean>;
        }>(
          "/profiles/ai-summaries",
          { profile_ids: pairs.map((p) => p.profileId), search_query: searchQuery },
        );
        setEnrichedProfiles((prev) => {
          const next = new Map(prev);
          for (const { apolloId, profileId } of pairs) {
            const summary = resp.summaries[profileId];
            if (!summary) continue;
            const existing = next.get(apolloId);
            if (existing) next.set(apolloId, { ...existing, ai_summary: summary });
          }
          return next;
        });
        setKeywordMatchMap((prev) => {
          const next = new Map(prev);
          for (const { apolloId, profileId } of pairs) {
            if (resp.keyword_matches[profileId] != null) {
              next.set(apolloId, resp.keyword_matches[profileId]);
            }
          }
          return next;
        });
      } catch { /* AI 总结失败不阻塞 */ }
    };

    const processBatch = async () => {
      // ── Step 1: 用 apollo_id 批量查 Hub ──────────────────────────────
      const apolloIds = batch.map((p) => p.apollo_id);
      let hubMap: Record<string, string> = {};
      try {
        hubMap = await checkExisting.mutateAsync({ apollo_ids: apolloIds });
        setExistingMap((prev) => ({ ...prev, ...hubMap }));
      } catch { /* 查重失败 → 全部走 enrich 路径 */ }

      // ── Step 2: 并行 enrich/fetch (不再逐个触发 AI 总结) ──────────
      const summaryPairs: Array<{ apolloId: string; profileId: string }> = [];

      await Promise.allSettled(batch.map(async (person) => {
        const hubProfileId = hubMap[person.apollo_id];

        if (hubProfileId) {
          // ── 已在 Hub → fetch ProfileOut ─────────────────────────────
          setEnrichStatusMap((prev) => new Map(prev).set(person.apollo_id, "enriched"));
          try {
            const { data: profile } = await api.get<ProfileOut>(`/profiles/${hubProfileId}`);
            setEnrichedProfiles((prev) => new Map(prev).set(person.apollo_id, profile));
            setExistingMap((prev) => ({ ...prev, [person.apollo_id]: hubProfileId }));
            summaryPairs.push({ apolloId: person.apollo_id, profileId: hubProfileId });
          } catch { /* fetch 失败不阻塞 */ }
          return;
        }

        // ── 不在 Hub → quickImport → fetch ProfileOut ─────────────────
        setEnrichStatusMap((prev) => new Map(prev).set(person.apollo_id, "enriching"));
        try {
          const profileId = await quickImport.mutateAsync(person);
          setExistingMap((prev) => ({ ...prev, [person.apollo_id]: profileId }));
          try {
            const { data: profile } = await api.get<ProfileOut>(`/profiles/${profileId}`);
            setEnrichedProfiles((prev) => new Map(prev).set(person.apollo_id, profile));
            summaryPairs.push({ apolloId: person.apollo_id, profileId });
          } catch { /* fetch 失败不阻塞 */ }
          setEnrichStatusMap((prev) => new Map(prev).set(person.apollo_id, "enriched"));
        } catch {
          setEnrichStatusMap((prev) => new Map(prev).set(person.apollo_id, "failed"));
        }
      }));

      // ── Step 3: 一次性批量生成 AI 总结 (1 次 LLM 替代 N 次) ────────
      await batchSummary(summaryPairs);
    };

    processBatch();
  }, [allResults]);

  // ── 历史选择: 回填搜索框 + 高级参数 ────────────────────────────────────
  const fillFromHistory = (item: SearchHistoryItem) => {
    setSelectedHistoryId(item.id);
    historyIdRef.current = item.id;
    setQuery(item.query);
    const params = item.search_params;
    if (params) {
      const titles = params.person_titles as string[] | undefined;
      const locations = params.person_locations as string[] | undefined;
      const domains = params.q_organization_domains_list as string[] | undefined;
      const seniorities = params.person_seniorities as string[] | undefined;
      setAdvTitles(titles?.join(", ") ?? "");
      setAdvLocations(locations?.join(", ") ?? "");
      setAdvDomains(domains?.join(", ") ?? "");
      setAdvSeniority(seniorities?.[0] ?? "");
    } else {
      setAdvTitles("");
      setAdvLocations("");
      setAdvDomains("");
      setAdvSeniority("");
    }
  };

  // ── 从 item 直接构建搜索参数 (不依赖 state, 避免闭包过期) ────────
  const buildParamsFromItem = (item: SearchHistoryItem): PeopleSearchRequest => {
    const params: PeopleSearchRequest = { page: 1, per_page: 5 };
    if (item.query) params.raw_query = item.query;
    const sp = item.search_params;
    if (sp) {
      if (sp.person_titles) params.person_titles = sp.person_titles as string[];
      if (sp.person_locations) params.person_locations = sp.person_locations as string[];
      if (sp.q_organization_domains_list) params.q_organization_domains_list = sp.q_organization_domains_list as string[];
      if (sp.person_seniorities) params.person_seniorities = sp.person_seniorities as string[];
      if (sp.q_keywords) params.q_keywords = sp.q_keywords as string;
    }
    params.history_id = item.id;
    return params;
  };

  // ── 历史恢复: 纯 DB 读 — 先渲染骨架, 异步填充 ProfileOut ────────────
  const restoreFromHistory = useCallback(async (item: SearchHistoryItem) => {
    searchVersionRef.current += 1;
    const version = searchVersionRef.current;
    const stale = () => searchVersionRef.current !== version;

    setAllResults([]);
    setExistingMap({});
    setEnrichStatusMap(new Map());
    setEnrichedProfiles(new Map());
    setKeywordMatchMap(new Map());
    parsedDimensionsRef.current = null;
    processedRef.current = new Set();
    setHasMore(false);
    setSearchEnabled(false);
    setSearchParams(null);
    setIsRestoring(true);

    try {
      const { data: cached } = await api.get<{
        people: ApolloPersonResult[];
        parsed_dimensions: Record<string, unknown> | null;
        has_more: boolean;
        loaded_pages: number;
      }>(`/profiles/search/history/${item.id}/results`);

      if (stale()) return;

      if (!cached.people?.length) {
        setIsRestoring(false);
        setSearchParams(buildParamsFromItem(item));
        setSearchEnabled(true);
        return;
      }

      // ── 立即渲染: 卡片骨架瞬间出现 ────────────────────────────────
      parsedDimensionsRef.current = cached.parsed_dimensions ?? item.parsed_dimensions;
      for (const p of cached.people) processedRef.current.add(p.apollo_id);
      setPage(cached.loaded_pages);
      setHasMore(cached.has_more);
      setAllResults(cached.people);
      setSearchEnabled(true);
      setIsRestoring(false);

      // ── 异步填充: checkExisting → batch fetch ProfileOut (纯 DB 读) ─
      const apolloIds = cached.people.map((p) => p.apollo_id);
      let hubMap: Record<string, string> = {};
      try {
        hubMap = await checkExisting.mutateAsync({ apollo_ids: apolloIds });
      } catch { return; }

      if (stale()) return;

      const profileIds = Object.values(hubMap);
      if (profileIds.length === 0) return;

      setExistingMap(hubMap);
      setEnrichStatusMap(() => {
        const m = new Map<string, EnrichStatus>();
        for (const id of Object.keys(hubMap)) m.set(id, "enriched");
        return m;
      });

      try {
        const { data: profiles } = await api.post<ProfileOut[]>("/profiles/batch", {
          profile_ids: profileIds,
        });
        if (stale()) return;

        const profileById = new Map(profiles.map((p) => [p.id, p]));
        const newProfiles = new Map<string, ProfileOut>();
        const newKw = new Map<string, boolean>();
        for (const [apolloId, profileId] of Object.entries(hubMap)) {
          const profile = profileById.get(profileId);
          if (profile) {
            newProfiles.set(apolloId, profile);
            if (profile.ai_summary) newKw.set(apolloId, true);
          }
        }
        setEnrichedProfiles(newProfiles);
        setKeywordMatchMap(newKw);
      } catch { /* batch fetch 失败不阻塞, 卡片仍显示 Apollo 基础数据 */ }
    } catch {
      if (stale()) return;
      setIsRestoring(false);
      setSearchParams(buildParamsFromItem(item));
      setSearchEnabled(true);
    }
  }, []);

  // ── URL historyId → 自动恢复 ────────────────────────────────────────
  const restored = useRef(false);
  useEffect(() => {
    if (restored.current || !urlHistoryId || !history.data?.data) return;
    const item = history.data.data.find((h) => h.id === urlHistoryId);
    if (!item) return;
    restored.current = true;
    fillFromHistory(item);
    restoreFromHistory(item);
  }, [urlHistoryId, history.data?.data, restoreFromHistory]);

  const handleHistorySelectAndSearch = (item: SearchHistoryItem) => {
    fillFromHistory(item);
    restoreFromHistory(item);
    navigate({ to: "/semantic-search", search: { historyId: item.id }, replace: true });
    if (isMobile) close();
  };

  // ── 卡片点击: enriched 直接跳转, 否则先导入 ────────────────────────────
  const handleInvestigate = useCallback(
    async (person: ApolloPersonResult) => {
      // ── 已 enrich 或已在 Hub → 直接跳转 (apollo_id 为主键) ──────────
      const profileId = existingMap[person.apollo_id]
        ?? (person.linkedin_url ? existingMap[person.linkedin_url] : undefined);
      if (profileId) {
        navigate({ to: "/profiles/$profileId", params: { profileId }, search: { historyId: selectedHistoryId ?? undefined } });
        return;
      }
      // ── 未 enrich → 手动导入 → 跳转 ───────────────────────────────
      setEnrichStatusMap((prev) => {
        const next = new Map(prev);
        next.set(person.apollo_id, "enriching");
        return next;
      });
      try {
        const id = await quickImport.mutateAsync(person);
        setEnrichStatusMap((prev) => {
          const next = new Map(prev);
          next.set(person.apollo_id, "enriched");
          return next;
        });
        navigate({ to: "/profiles/$profileId", params: { profileId: id }, search: { historyId: selectedHistoryId ?? undefined } });
      } catch {
        setEnrichStatusMap((prev) => {
          const next = new Map(prev);
          next.set(person.apollo_id, "failed");
          return next;
        });
        toast.error(t("semanticSearch.importFailed"));
      }
    },
    [existingMap, navigate, quickImport, selectedHistoryId],
  );

  // ── 建议卡片搜索 ──────────────────────────────────────────────────────
  const handleSuggestion = (suggestionQuery: string) => {
    setQuery(suggestionQuery);
  };

  // ── 新建搜索: 清空一切, 回到欢迎面板 ──────────────────────────────────
  const handleNewSearch = () => {
    searchVersionRef.current += 1;          // ← 作废进行中的 restoreFromHistory
    setSelectedHistoryId(null);
    historyIdRef.current = null;
    navigate({ to: "/semantic-search", search: {}, replace: true });
    setQuery("");
    setAdvTitles("");
    setAdvLocations("");
    setAdvDomains("");
    setAdvSeniority("");
    setShowAdvanced(false);
    setSearchEnabled(false);
    setSearchParams(null);
    setAllResults([]);
    setExistingMap({});
    setEnrichStatusMap(new Map());
    setEnrichedProfiles(new Map());
    setKeywordMatchMap(new Map());
    parsedDimensionsRef.current = null;
    processedRef.current = new Set();
    setHasMore(false);
    setIsRestoring(false);             // ← 立即清除恢复态
    if (isMobile) close();
  };

  const hasAdvanced = !!(advTitles || advLocations || advDomains || (advSeniority && advSeniority !== "all"));
  const hasSearched = searchEnabled && allResults.length > 0;

  return (
    <div className="flex h-full">
      {/* ── 左栏: 搜索历史侧栏 ─────────────────────────────────────────────── */}
      {/* Desktop sidebar (push mode) */}
      {!isMobile && (
        <div
          className={cn(
            "shrink-0 overflow-hidden transition-[width,margin] duration-300",
            sidebarOpen ? "w-64 mr-4" : "w-0 mr-0",
          )}
        >
          <div className="flex w-64 min-w-64 h-full flex-col overflow-hidden border border-[--nuwa-border] bg-[--nuwa-bg-elevated]">
            <SearchSidebar
              items={history.data?.data ?? []}
              selectedId={selectedHistoryId}
              onSelect={handleHistorySelectAndSearch}
              onNew={handleNewSearch}
              onDelete={(id) => deleteHistory.mutate(id)}
              isLoading={history.isLoading}
            />
          </div>
        </div>
      )}
      {/* Mobile sidebar (overlay mode) */}
      {isMobile && sidebarOpen && (
        <>
          <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]" onClick={close} />
          <div className="fixed inset-y-0 left-0 z-50 w-72 border-r border-[--nuwa-border] shadow-2xl" style={{ backgroundColor: "var(--nuwa-bg-elevated)" }}>
            <div className="flex w-72 min-w-72 h-full flex-col overflow-hidden">
              <SearchSidebar
                items={history.data?.data ?? []}
                selectedId={selectedHistoryId}
                onSelect={handleHistorySelectAndSearch}
                onNew={handleNewSearch}
                onDelete={(id) => deleteHistory.mutate(id)}
                isLoading={history.isLoading}
              />
            </div>
          </div>
        </>
      )}

      {/* ── 右栏: 搜索 + 结果 ────────────────────────────────────────────── */}
      <div className="flex min-h-0 flex-1 flex-col border border-[--nuwa-border] bg-[--nuwa-bg-elevated] overflow-hidden">

        {/* ── 搜索栏 (有结果/恢复中时隐藏) ────────────────────────────── */}
        {!hasSearched && !isFetching && !isRestoring && (
          <div className="shrink-0">
            {/* ── 搜索行 (对齐侧栏 header: px-4 py-3, h-9 匹配新建按钮) ── */}
            <div className="flex items-center gap-2 px-4 py-3">
              <button
                type="button"
                onClick={toggle}
                className="shrink-0 flex items-center justify-center w-9 h-9 border border-[--nuwa-border] text-[--nuwa-fg-muted] hover:bg-accent hover:text-white hover:border-accent transition-colors cursor-pointer"
                title={sidebarOpen ? t("sidebar.collapse") : t("sidebar.expand")}
              >
                <SidebarSimple size={16} />
              </button>
              <div className="relative flex-1">
                <MagnifyingGlass className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[--nuwa-fg-muted]" size={14} />
                <Input
                  placeholder={t("semanticSearch.placeholder")}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="h-9 pl-8 text-xs"
                />
              </div>
              <Button type="button" size="sm" onClick={handleSearch} disabled={isLoading && page === 1} className="h-9 text-xs">
                {isLoading && page === 1 ? t("semanticSearch.searching") : t("common.search")}
              </Button>
            </div>

            {/* ── 高级过滤 (border-b 下方) ────────────────────────── */}
            <div className="px-4 py-2">
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className="h-7 gap-1 text-xs text-[--nuwa-fg-muted]"
                >
                  <Sliders size={12} />
                  {t("semanticSearch.advancedFilter")}
                </Button>

                {hasAdvanced && (
                  <>
                    {advTitles && <Badge variant="secondary" className="text-xs">{t("semanticSearch.filter.title", { value: advTitles })}</Badge>}
                    {advLocations && <Badge variant="secondary" className="text-xs">{t("semanticSearch.filter.location", { value: advLocations })}</Badge>}
                    {advDomains && <Badge variant="secondary" className="text-xs">{t("semanticSearch.filter.domain", { value: advDomains })}</Badge>}
                    {advSeniority && advSeniority !== "all" && (
                      <Badge variant="secondary" className="text-xs">
                        {t("semanticSearch.filter.seniority", { value: SENIORITY_OPTIONS.find((o) => o.value === advSeniority)?.label })}
                      </Badge>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => { setAdvTitles(""); setAdvLocations(""); setAdvDomains(""); setAdvSeniority(""); }}
                      className="h-6 gap-1 text-xs text-[--nuwa-fg-muted]"
                    >
                      <X size={12} />
                      {t("common.clear")}
                    </Button>
                  </>
                )}
              </div>

              {/* ── 展开的高级过滤面板 ──────────────────────────── */}
              {showAdvanced && (
                <div className="mt-2 grid grid-cols-2 gap-3 border border-[--nuwa-border] bg-[--nuwa-bg-elevated]/30 p-4 sm:grid-cols-4">
                  <div>
                    <label className="mb-1 block text-xs text-[--nuwa-fg-muted]">{t("semanticSearch.jobTitle")}</label>
                    <Input placeholder="CTO, VP Engineering" value={advTitles} onChange={(e) => setAdvTitles(e.target.value)} className="h-9 text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-[--nuwa-fg-muted]">{t("semanticSearch.location")}</label>
                    <Input placeholder="San Francisco, Beijing" value={advLocations} onChange={(e) => setAdvLocations(e.target.value)} className="h-9 text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-[--nuwa-fg-muted]">{t("semanticSearch.companyDomain")}</label>
                    <Input placeholder="stripe.com, google.com" value={advDomains} onChange={(e) => setAdvDomains(e.target.value)} className="h-9 text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-[--nuwa-fg-muted]">{t("semanticSearch.seniority")}</label>
                    <Select value={advSeniority} onValueChange={setAdvSeniority}>
                      <SelectTrigger className="h-9 text-sm">
                        <SelectValue placeholder={t("semanticSearch.all")} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">{t("semanticSearch.all")}</SelectItem>
                        {SENIORITY_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── 结果信息栏 (有结果时显示) ────────────────────────────────── */}
        {hasSearched && (
          <div className="shrink-0 flex items-center justify-between border-b border-[--nuwa-border] px-4 py-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={toggle}
                className="shrink-0 flex items-center justify-center w-9 h-9 border border-[--nuwa-border] text-[--nuwa-fg-muted] hover:bg-accent hover:text-white hover:border-accent transition-colors cursor-pointer"
                title={sidebarOpen ? t("sidebar.collapse") : t("sidebar.expand")}
              >
                <SidebarSimple size={16} />
              </button>
              {!sidebarOpen && (
                <button
                  type="button"
                  onClick={handleNewSearch}
                  className="shrink-0 flex items-center gap-1.5 h-9 px-3 border border-[--nuwa-border] text-xs text-[--nuwa-fg-muted] hover:bg-accent hover:text-white hover:border-accent transition-colors cursor-pointer"
                >
                  <Plus size={12} />
                  {t("common.new")}
                </button>
              )}
              <span className="text-sm text-[--nuwa-fg-muted]">
                {t("semanticSearch.loaded", { count: people.length })}
              </span>
            </div>
            {hasMore && (
              <Button variant="ghost" size="sm" onClick={handleLoadMore} disabled={isFetching} className="h-9 text-xs">
                {isFetching ? t("common.loading") : t("common.loadMore")}
              </Button>
            )}
          </div>
        )}

        {/* ── 可滚动结果区 ──────────────────────────────────────────── */}
        <div className="min-h-0 flex-1 flex flex-col overflow-y-auto">
          {(isFetching || isRestoring) && allResults.length === 0 ? (
            <div className="flex flex-1 items-center justify-center">
              <Spinner size="lg" />
            </div>
          ) : hasSearched ? (
            <SearchResultsList
              people={people}
              parsedDimensions={parsedDimensionsRef.current}
              enrichStatusMap={enrichStatusMap}
              enrichedProfiles={enrichedProfiles}
              keywordMatchMap={keywordMatchMap}
              onInvestigate={handleInvestigate}
            />
          ) : searchEnabled && !isFetching ? (
            <div className="flex flex-1 flex-col items-center justify-center text-[--nuwa-fg-muted]">
              <p className="text-lg">{t("common.noResults")}</p>
              <p className="text-sm">{t("semanticSearch.adjustFilters")}</p>
            </div>
          ) : (
            <SemanticSearchWelcome onSuggest={handleSuggestion} />
          )}
        </div>

      </div>
    </div>
  );
}

// ─── 欢迎引导面板 ────────────────────────────────────────────────────────────

function SemanticSearchWelcome({ onSuggest }: { onSuggest: (query: string) => void }) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col items-center px-4 md:px-8 py-4 md:py-8 md:pb-16 md:my-auto">
      {/* ── 标题 ────────────────────────────────────────────────────── */}
      <MagnifyingGlass size={48} weight="thin" className="hidden md:block text-[--nuwa-fg-subtle]" />
      <h2 className="hidden md:block mt-4 text-xl font-semibold text-[--nuwa-fg]">
        {t("semanticSearch.title")}
      </h2>
      <p className="hidden md:block mt-2 text-sm text-[--nuwa-fg-muted] text-center max-w-lg">
        {t("semanticSearch.description")}
      </p>

      {/* ── 建议卡片 ──────────────────────────────────────────────── */}
      <div className="md:mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-2xl">
        {SUGGESTIONS.map((s) => (
          <button
            key={s.titleKey}
            type="button"
            onClick={() => onSuggest(s.query)}
            className="text-left"
          >
            <GlassPanel className="h-full transition-colors hover:bg-[--nuwa-bg-subtle] cursor-pointer">
              <div className="flex flex-col gap-3">
                <div className="flex size-10 items-center justify-center border border-[--nuwa-border] bg-[--nuwa-bg-subtle]">
                  <s.icon size={20} className="text-[--nuwa-fg-muted]" />
                </div>
                <h3 className="text-sm font-medium text-[--nuwa-fg]">
                  {t(s.titleKey)}
                </h3>
                <p className="text-xs text-[--nuwa-fg-muted] leading-relaxed line-clamp-2">
                  {s.query}
                </p>
              </div>
            </GlassPanel>
          </button>
        ))}
      </div>

      {/* ── 使用提示 ──────────────────────────────────────────────── */}
      <p className="md:hidden mt-4 text-xs text-[--nuwa-fg-subtle] text-center">
        {t("semanticSearch.tips.short")}
      </p>
      <div className="hidden md:block mt-8 text-xs text-[--nuwa-fg-subtle] text-center max-w-md space-y-1">
        <p>{t("semanticSearch.tips.naturalLang")}</p>
        <p>{t("semanticSearch.tips.domain")}</p>
      </div>
    </div>
  );
}
