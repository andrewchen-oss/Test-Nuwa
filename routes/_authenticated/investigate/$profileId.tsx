/**
 * [INPUT]: 依赖 @tanstack/react-router, @/hooks/use-investigation, @/hooks/use-profiles,
 *          @/components/investigate/investigation-terminal, @/components/ui/button,
 *          @phosphor-icons/react, react-i18next 的 useTranslation
 * [OUTPUT]: 对外提供 /_authenticated/investigate/$profileId 路由 (调查终端全屏页)
 * [POS]: routes/_authenticated/investigate 的主页面, 全屏宽度沉浸式调查台
 * [PROTOCOL]: 变更时更新此头部, 然后检查 CLAUDE.md
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { InvestigationTerminal } from "@/components/investigate/investigation-terminal";
import { useInvestigation } from "@/hooks/use-investigation";
import { useProfileDetail } from "@/hooks/use-profiles";
import { ArrowLeft, ArrowsClockwise } from "@phosphor-icons/react";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/_authenticated/investigate/$profileId")({
  component: InvestigateProfilePage,
});

// ─── 调查终端页 ──────────────────────────────────────────────────────────────

function InvestigateProfilePage() {
  const { t } = useTranslation();
  const { profileId } = Route.useParams();
  const { data: profile } = useProfileDetail(profileId);
  const investigation = useInvestigation(profileId);

  const fullName = profile
    ? [profile.first_name, profile.last_name].filter(Boolean).join(" ") || "\u2014"
    : "\u2014";

  return (
    <div className="h-full">
      <div className="flex h-full flex-col border border-[--nuwa-border] bg-[--nuwa-bg-elevated] overflow-hidden">
        {/* ── Header ───────────────────────────────────────────────────── */}
        <div className="flex shrink-0 items-center justify-between px-3 pt-3 pb-3 md:px-5 md:pt-5">
          <div className="flex min-w-0 items-center gap-3">
            <Link to="/profiles/$profileId" params={{ profileId }}>
              <Button variant="ghost" size="icon" className="shrink-0">
                <ArrowLeft size={16} />
              </Button>
            </Link>
            <div className="min-w-0">
              {/* ── 移动端缩小标题字号, 副标题更紧凑 ──────── */}
              <h1 className="text-base font-bold md:text-xl">{fullName}</h1>
              {profile?.title && (
                <p className="text-xs text-[--nuwa-fg-muted] md:text-sm">
                  {profile.title}
                  {profile.current_company && ` @ ${profile.current_company}`}
                </p>
              )}
            </div>
          </div>

          {/* ── 重新调查: 移动端缩小间距, 文字不换行 ──────── */}
          {investigation.status === "completed" && (
            <Button
              variant="outline"
              size="sm"
              className="shrink-0 whitespace-nowrap"
              onClick={() => investigation.start(true)}
            >
              <ArrowsClockwise size={16} className="mr-1 md:mr-2" />
              {t("investigate.reInvestigate")}
            </Button>
          )}
        </div>

        {/* ── 调查终端 ─────────────────────────────────────────────────── */}
        <div className="min-h-0 flex-1 flex flex-col overflow-hidden px-3 pb-3 md:px-5 md:pb-5">
          <InvestigationTerminal
            lines={investigation.lines}
            status={investigation.status}
            summary={investigation.summary}
            onStart={investigation.start}
            onLoadHistory={investigation.loadHistory}
            hasHistory={!!investigation.latestInvestigation}
          />
        </div>
      </div>
    </div>
  );
}
