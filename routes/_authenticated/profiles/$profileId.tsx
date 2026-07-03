/**
 * [INPUT]: 依赖 @tanstack/react-router, @/hooks/use-profiles (useProfileDetail/useEnrichProfile),
 *          @/hooks/use-signals, @/components/profiles/profile-card,
 *          @/components/ui/primitives (button, separator),
 *          @/components/ui/badge, @/components/ui/layout (card, glass-panel),
 *          @/components/ui/feedback/spinner, @/components/ui/display/status-dot,
 *          @/lib/severity-theme, @phosphor-icons/react, sonner, @/types/api,
 *          react-i18next 的 useTranslation
 * [OUTPUT]: 对外提供 /_authenticated/profiles/$profileId 路由 (Profile 详情页 — 档案 + 风险概览 + 调查入口)
 * [POS]: routes/_authenticated/profiles 的详情页, 展示基本档案 + 风险概览 + 调查入口
 * [PROTOCOL]: 变更时更新此头部, 然后检查 CLAUDE.md
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/layout/card";
import { GlassPanel } from "@/components/ui/layout/glass-panel";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/feedback/spinner";
import { ProfileCard } from "@/components/profiles/profile-card";
import {
  useProfileDetail,
  useEnrichProfile,
} from "@/hooks/use-profiles";
import { useSignals } from "@/hooks/use-signals";
import { StatusDot } from "@/components/ui/display/status-dot";
import { type SeverityLevel } from "@/lib/severity-theme";
import {
  ArrowLeft,
  LinkedinLogo,
  Envelope,
  Buildings,
  Sparkle,
  MagnifyingGlass,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import type { ProfileOut } from "@/types/api";

type ProfileSearch = { historyId?: string };

export const Route = createFileRoute("/_authenticated/profiles/$profileId")({
  validateSearch: (search: Record<string, unknown>): ProfileSearch => ({
    historyId: typeof search.historyId === "string" ? search.historyId : undefined,
  }),
  component: ProfileDetailPage,
});

// ─── 未 Enrich 时的基本信息卡片 ─────────────────────────────────────────────

function BasicInfoCard({ profile }: { profile: ProfileOut }) {
  const { t } = useTranslation();
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t("profiles.basicInfo")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {profile.email && (
          <div className="flex items-center gap-2 text-sm">
            <Envelope size={16} className="text-[--nuwa-fg-muted]" />
            <a href={`mailto:${profile.email}`} className="hover:underline">
              {profile.email}
            </a>
          </div>
        )}
        {profile.current_company && (
          <div className="flex items-center gap-2 text-sm">
            <Buildings size={16} className="text-[--nuwa-fg-muted]" />
            {profile.current_company}
            {profile.title && (
              <span className="text-[--nuwa-fg-muted]">· {profile.title}</span>
            )}
          </div>
        )}
        {profile.linkedin_url && (
          <div className="flex items-center gap-2 text-sm">
            <LinkedinLogo size={16} className="text-[--nuwa-fg-muted]" />
            <a
              href={profile.linkedin_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[--nuwa-fg-muted] hover:text-[--nuwa-fg] hover:underline"
            >
              LinkedIn Profile
            </a>
          </div>
        )}
        <SourceBadges profile={profile} />
      </CardContent>
    </Card>
  );
}

// ─── 来源 + 时间 Badge ──────────────────────────────────────────────────────

function SourceBadges({ profile }: { profile: ProfileOut }) {
  const { t } = useTranslation();
  const labels: Record<string, string> = {
    csv: "LinkedIn CSV",
    google: "Google",
    apollo_search: "Nuwa World",
  };
  return (
    <div className="flex gap-2">
      <Badge variant="outline">{labels[profile.source] ?? profile.source}</Badge>
      {profile.connected_on && (
        <Badge variant="secondary">{t("profiles.connectedOn", { date: profile.connected_on })}</Badge>
      )}
    </div>
  );
}

// ─── 详情页 ──────────────────────────────────────────────────────────────────

function ProfileDetailPage() {
  const { t } = useTranslation();
  const { profileId } = Route.useParams();
  const { historyId } = Route.useSearch();
  const { data: profile, isLoading } = useProfileDetail(profileId);
  const { data: signalData } = useSignals(profileId);
  const enrichMutation = useEnrichProfile();

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!profile) return null;

  const fullName =
    [profile.first_name, profile.last_name].filter(Boolean).join(" ") || "—";
  const isEnriched = profile.enrichment_status === "enriched";

  // ── Enrich 按钮可见性: 未 enrich / enriched 超过 6 个月 ──────────
  const enrichedOverSixMonths = (() => {
    if (!isEnriched) return false;
    const dateStr = profile.enriched_at || profile.created_at;
    if (!dateStr) return false;
    const diffMs = Date.now() - new Date(dateStr).getTime();
    return diffMs > 180 * 24 * 60 * 60 * 1000;
  })();
  const showEnrichButton = !isEnriched || enrichedOverSixMonths;

  const handleEnrich = async () => {
    try {
      await enrichMutation.mutateAsync(profileId);
      toast.success(t("profiles.enrichComplete"));
    } catch {
      toast.error(t("profiles.enrichError"));
    }
  };

  return (
    <div className="h-full">
      <div className="h-full overflow-y-auto border border-[--nuwa-border] bg-[--nuwa-bg-elevated] p-3 md:p-5">
        <div className="space-y-6">
          {/* ── Header ──────────────────────────────────────────────── */}
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-3">
              <Link to="/semantic-search" search={{ historyId }}>
                <Button variant="ghost" size="icon">
                  <ArrowLeft size={16} />
                </Button>
              </Link>
              <h1 className="text-title">{fullName}</h1>
            </div>
            <div className="flex gap-2">
              {showEnrichButton && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleEnrich}
                  disabled={enrichMutation.isPending}
                >
                  <Sparkle size={16} className="mr-2" />
                  {enrichMutation.isPending
                    ? t("profiles.enrichingOne")
                    : enrichedOverSixMonths
                      ? t("profiles.reEnrich")
                      : t("profiles.enrich")}
                </Button>
              )}
            </div>
          </div>

          {/* ── 基本档案 ──────────────────────────────────────────── */}
          {isEnriched ? (
            <ProfileCard profile={profile} />
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              <BasicInfoCard profile={profile} />
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12 text-[--nuwa-fg-muted]">
                  <Sparkle size={32} className="mb-2" />
                  <p>{t("profiles.notEnriched")}</p>
                  <p className="text-sm">{t("profiles.enrichPrompt")}</p>
                </CardContent>
              </Card>
            </div>
          )}

          {/* ── 风险 / 调查入口 ──────────────────────────────────── */}
          <Separator />
          {/* ── 风险区域: 移动端纵向堆叠, 桌面端水平排列 ──── */}
          <GlassPanel className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            {profile.investigated_at ? (
              <>
                <div className="flex items-center gap-3">
                  <StatusDot severity={(signalData?.max_severity || "none") as SeverityLevel} className="size-3" />
                  <span className="text-sm">
                    {t("profiles.riskLevel", {
                      level: (signalData?.max_severity || "none").toUpperCase(),
                      count: signalData?.signal_count || 0,
                      date: new Date(profile.investigated_at).toLocaleDateString(),
                    })}
                  </span>
                </div>
                <Link to="/investigate/$profileId" params={{ profileId }}>
                  <Button variant="outline" size="sm" className="w-full md:w-auto">
                    <MagnifyingGlass size={16} className="mr-2" />
                    {t("profiles.viewReport")}
                  </Button>
                </Link>
              </>
            ) : (
              <>
                <Link to="/investigate/$profileId" params={{ profileId }} className="w-full md:w-auto">
                  <Button size="sm" className="w-full md:w-auto">
                    <MagnifyingGlass size={16} className="mr-2" />
                    {t("profiles.startInvestigation")}
                  </Button>
                </Link>
                <span className="text-sm text-[--nuwa-fg-muted]">{t("profiles.enrichFirst")}</span>
              </>
            )}
          </GlassPanel>
        </div>
      </div>
    </div>
  );
}
