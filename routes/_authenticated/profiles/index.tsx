/**
 * [INPUT]: 依赖 @tanstack/react-router, @/hooks/use-profiles,
 *          @/components/profiles/profile-table, @/components/profiles/import-csv-dialog,
 *          @/components/profiles/profile-filters, @/components/ui/primitives (button, input),
 *          @/components/ui/navigation/pagination, @/components/ui/feedback/spinner,
 *          @phosphor-icons/react, sonner, react-i18next 的 useTranslation
 * [OUTPUT]: 对外提供 /_authenticated/profiles/ 路由 (Profiles 列表页)
 * [POS]: routes/_authenticated/profiles 的首页，展示列表 + 搜索 + 过滤 + 导入 + 批量 Enrich
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import { useState } from "react";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { type RowSelectionState } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/feedback/spinner";
import { Pagination } from "@/components/ui/navigation/pagination";
import { ProfileTable } from "@/components/profiles/profile-table";

import {
  ProfileFilters,
  type ProfileFilterState,
} from "@/components/profiles/profile-filters";
import { useProfiles, useBatchEnrich } from "@/hooks/use-profiles";
import { MagnifyingGlass, Sparkle } from "@phosphor-icons/react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/_authenticated/profiles/")({
  beforeLoad: () => { throw redirect({ to: "/dashboard" }); },
  component: ProfilesPage,
});

function ProfilesPage() {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState<ProfileFilterState>({});
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  const { data, isLoading } = useProfiles(
    page,
    20,
    search || undefined,
    undefined,
    filters,
  );
  const batchEnrich = useBatchEnrich();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1);
  };

  const handleFiltersChange = (f: ProfileFilterState) => {
    setFilters(f);
    setPage(1);
  };

  const selectedIds = Object.keys(rowSelection).filter(
    (k) => rowSelection[k],
  );

  const handleBatchEnrich = () => {
    if (selectedIds.length === 0) return;
    const toastId = toast.loading(
      t("profiles.enriching", { count: selectedIds.length }),
    );
    batchEnrich.mutate(selectedIds, {
      onSuccess: () => {
        toast.success(t("profiles.enrichSubmitted"), { id: toastId });
        setRowSelection({});
      },
      onError: () => {
        toast.error(t("profiles.enrichFailed"), { id: toastId });
      },
    });
  };

  const totalPages = data ? Math.ceil(data.total / data.size) : 0;

  return (
    <div className="h-full">
      <div className="flex h-full flex-col border border-[--nuwa-border] bg-[--nuwa-bg-elevated] overflow-hidden">
        {/* ── 固定头部区 ──────────────────────────────────────────────── */}
        <div className="shrink-0 space-y-4 p-3 pb-3 md:p-5 md:pb-3">
          {/* ── Header ────────────────────────────────────────────────── */}
          <div className="flex items-center justify-between">
            <h1 className="text-heading">{t("profiles.myContacts")}</h1>
            <div className="flex gap-2">
              {selectedIds.length > 0 && (
                <Button
                  size="sm"
                  onClick={handleBatchEnrich}
                  disabled={batchEnrich.isPending}
                >
                  <Sparkle size={16} className="mr-2" />
                  {t("profiles.enrichCount", { count: selectedIds.length })}
                </Button>
              )}
              {/* CSV import hidden — Oracle is now the primary entry point */}
              {/* <ImportCsvDialog /> */}
            </div>
          </div>

          {/* ── 搜索 + 过滤 ──────────────────────────────────────────── */}
          <div className="space-y-3">
            <form onSubmit={handleSearch} className="flex gap-2">
              <div className="relative flex-1">
                <MagnifyingGlass size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[--nuwa-fg-muted]" />
                <Input
                  placeholder={t("profiles.searchPlaceholder")}
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Button type="submit" variant="secondary" size="sm">
                {t("common.search")}
              </Button>
            </form>
            <ProfileFilters filters={filters} onChange={handleFiltersChange} />
          </div>

          {/* ── 统计 ──────────────────────────────────────────────────── */}
          {data && (
            <div className="text-caption text-[--nuwa-fg-muted]">
              {t("profiles.totalCount", { count: data.total })}
            </div>
          )}
        </div>

        {/* ── 可滚动表格区 ──────────────────────────────────────────── */}
        {isLoading ? (
          <div className="flex flex-1 items-center justify-center">
            <Spinner size="lg" />
          </div>
        ) : (
          <div className="min-h-0 flex-1 overflow-auto px-3 md:px-5">
            <ProfileTable
              profiles={data?.items ?? []}
              rowSelection={rowSelection}
              onRowSelectionChange={setRowSelection}
            />
          </div>
        )}

        {/* ── 分页 ────────────────────────────────────────────────────── */}
        {!isLoading && totalPages > 1 && (
          <div className="shrink-0 flex items-center justify-between border-t border-[--nuwa-border] px-5 py-2">
            <span className="text-caption text-[--nuwa-fg-muted]">
              {t("profiles.totalItems", { count: data?.total })}
            </span>
            <Pagination
              page={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </div>
        )}
      </div>
    </div>
  );
}
