/**
 * [INPUT]: 依赖 @tanstack/react-router, @/hooks/use-credits, @/hooks/use-auth,
 *          @/hooks/use-invite, @/components/ui (Dialog, Spinner, ProgressBar),
 *          @/components/dashboard/subscription-manager,
 *          @/components/bug-report/bug-report-dialog,
 *          @phosphor-icons/react, @/lib/utils, sonner, react,
 *          react-i18next 的 useTranslation
 * [OUTPUT]: 对外提供 /_authenticated/dashboard/ 路由 (账户中心)
 * [POS]: routes/_authenticated/dashboard 首页, bento 全宽, profile+handle+invite+credits+plan+流水+活动+反馈入口
 * [PROTOCOL]: 变更时更新此头部, 然后检查 CLAUDE.md
 */

import { useState, useEffect, useCallback } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  useCredits,
  useTransactions,
  useCheckHandle,
  useUpdateProfile,
  useActivity,
} from "@/hooks/use-credits";
import { useAuth } from "@/hooks/use-auth";
import { Spinner } from "@/components/ui/feedback/spinner";
import { ProgressBar } from "@/components/ui/display/progress-bar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  CoinVertical,
  Wallet,
  EnvelopeSimple,
  SignOut,
  Copy,
  ArrowDown,
  ArrowUp,
  PencilSimple,
  Check,
  X,
  At,
  CircleNotch,
  CheckCircle,
  XCircle,
  Brain,
  ChatCircle,
  UserFocus,
  Warning,
  Lightning,
  UserPlus,
  Link,
  PaperPlaneTilt,
  Bug,
} from "@phosphor-icons/react";
import { useInviteInfo, useSendInviteEmail } from "@/hooks/use-invite";
import { SubscriptionManager } from "@/components/dashboard/subscription-manager";
import { BugReportDialog } from "@/components/bug-report/bug-report-dialog";
import { usePricingStore } from "@/stores/pricing-store";
import axios from "axios";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/_authenticated/dashboard/")({
  component: DashboardPage,
});

/* ------------------------------------------------------------------ */
/*                       常量映射                                       */
/* ------------------------------------------------------------------ */

// ── reason key 映射 (值为 i18n key) ────────────────────────────────────────
const REASON_KEYS: Record<string, string> = {
  investigation: "reason.investigation",
  deep_research: "reason.deep_research",
  face_search: "reason.face_search",
  oracle_chat: "reason.oracle_chat",
  oracle_face_search: "reason.oracle_face_search",
  oracle_deep_research: "reason.oracle_deep_research",
  enrichment: "reason.enrichment",
  semantic_search: "reason.semantic_search",
  invite_reward: "reason.invite_reward",
};

const ACTIVITY_ICONS: Record<string, typeof Brain> = {
  research: Brain,
  oracle: ChatCircle,
  face_search: UserFocus,
};

/* ------------------------------------------------------------------ */
/*                       Handle Claim Dialog                           */
/* ------------------------------------------------------------------ */

function HandleClaimDialog({
  open,
  onOpenChange,
  currentHandle,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  currentHandle: string | null;
}) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState("");
  const { data: check, isLoading: checking } = useCheckHandle(draft);
  const mutation = useUpdateProfile();

  // ── reset on open ──
  useEffect(() => {
    if (open) setDraft(currentHandle || "");
  }, [open, currentHandle]);

  const canSubmit = draft.length >= 3 && check?.available && !mutation.isPending;

  const handleClaim = () => {
    if (!canSubmit) return;
    mutation.mutate({ handle: draft }, {
      onSuccess: (res) => {
        if (res.success) {
          toast.success(t("dashboard.handle.claimed", { handle: res.handle }));
          onOpenChange(false);
        } else {
          toast.error(res.reason || "Failed");
        }
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-[--nuwa-fg]">
            {currentHandle ? t("dashboard.handle.changeTitle") : t("dashboard.handle.claimTitle")}
          </DialogTitle>
          <DialogDescription className="text-[--nuwa-fg-muted]">
            {currentHandle
              ? t("dashboard.handle.changeDesc")
              : t("dashboard.handle.claimDesc")}
          </DialogDescription>
        </DialogHeader>

        {/* ── Input ── */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-sm text-[--nuwa-fg-subtle]">@</span>
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 30))}
              className="flex-1 h-9 px-3 text-sm bg-transparent border border-[--nuwa-border] text-[--nuwa-fg] outline-none focus:border-[--nuwa-accent] transition-colors"
              placeholder="your_handle"
              autoFocus
            />
          </div>

          {/* ── Status ── */}
          <div className="flex items-center gap-2 min-h-[1.25rem]">
            {draft.length > 0 && draft.length < 3 && (
              <span className="text-[11px] text-[--nuwa-fg-subtle]">{t("dashboard.handle.minChars")}</span>
            )}
            {draft.length >= 3 && checking && (
              <CircleNotch size={12} className="animate-spin text-[--nuwa-fg-subtle]" />
            )}
            {draft.length >= 3 && !checking && check && (
              check.available ? (
                <span className="flex items-center gap-1 text-[11px] text-[--nuwa-success]">
                  <CheckCircle size={12} /> {t("dashboard.handle.available", { handle: draft })}
                </span>
              ) : (
                <span className="flex items-center gap-1 text-[11px] text-[--nuwa-error]">
                  <XCircle size={12} />
                  {check.reason === "taken" ? t("dashboard.handle.taken") : check.reason === "reserved" ? t("dashboard.handle.reserved") : t("dashboard.handle.invalid")}
                </span>
              )
            )}
          </div>

          {/* ── Warning ── */}
          <div className="flex items-start gap-2 px-3 py-2 border border-[--nuwa-border] bg-[--nuwa-bg-elevated]">
            <Warning size={14} className="text-[--nuwa-warning] shrink-0 mt-0.5" />
            <p className="text-[11px] text-[--nuwa-fg-muted] leading-relaxed">
              {t("dashboard.handle.warning")}
            </p>
          </div>
        </div>

        <DialogFooter>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="px-4 py-2 text-xs border border-[--nuwa-border] text-[--nuwa-fg-muted] hover:text-[--nuwa-fg] transition-colors cursor-pointer"
          >
            {t("common.cancel")}
          </button>
          <button
            type="button"
            onClick={handleClaim}
            disabled={!canSubmit}
            className={cn(
              "px-4 py-2 text-xs transition-colors",
              canSubmit
                ? "border border-[--nuwa-border] text-[--nuwa-fg-muted] hover:text-[--nuwa-error] hover:border-[--nuwa-error] cursor-pointer"
                : "border border-[--nuwa-border] text-[--nuwa-fg-subtle] cursor-not-allowed",
            )}
          >
            {mutation.isPending ? (
              <CircleNotch size={14} className="animate-spin" />
            ) : (
              t("common.confirm")
            )}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/*                       Invite Section                                */
/* ------------------------------------------------------------------ */

function InviteSection() {
  const { t } = useTranslation();
  const { data: invite } = useInviteInfo();
  const sendMutation = useSendInviteEmail();
  const [email, setEmail] = useState("");

  if (!invite) return null;

  const copyLink = () => {
    navigator.clipboard.writeText(invite.invite_link);
    toast.success(t("invite.linkCopied"));
  };

  const handleSend = () => {
    if (!email) return;
    sendMutation.mutate(email, {
      onSuccess: () => {
        toast.success(t("invite.sent"));
        setEmail("");
      },
      onError: (err: unknown) => {
        const msg = axios.isAxiosError(err)
          ? err.response?.data?.detail || "Failed"
          : "Failed";
        toast.error(msg);
      },
    });
  };

  return (
    <div className="flex flex-col min-h-[250px] md:min-h-0 border border-[--nuwa-border] bg-[--nuwa-bg-elevated] overflow-hidden">
      {/* ── sticky header ── */}
      <div className="shrink-0 flex items-center justify-between px-3 py-2 md:px-4 md:py-3 border-b border-[--nuwa-border]">
        <div className="flex items-center gap-2">
          <UserPlus size={14} className="text-[--nuwa-fg-subtle]" />
          <span className="text-xs text-[--nuwa-fg-muted] font-medium">{t("invite.title")}</span>
        </div>
        {invite.total_invited > 0 && (
          <span className="text-[10px] text-[--nuwa-fg-subtle]">
            {t("invite.totalInvited", { count: invite.total_invited })}
          </span>
        )}
      </div>

      {/* ── 操作区 ── */}
      <div className="shrink-0 px-3 py-2 md:px-4 md:py-3 space-y-2 border-b border-[--nuwa-border]">
        <button
          type="button"
          onClick={copyLink}
          className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[--nuwa-border]",
            "text-[--nuwa-fg-muted] hover:text-[--nuwa-accent] hover:border-[--nuwa-accent]",
            "transition-colors cursor-pointer",
          )}
        >
          <Link size={12} />
          {t("invite.copyLink")}
        </button>
        <div className="flex items-center gap-2">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            placeholder={t("invite.emailPlaceholder")}
            className="flex-1 h-8 px-3 text-xs bg-transparent border border-[--nuwa-border] text-[--nuwa-fg] outline-none focus:border-[--nuwa-accent] transition-colors"
          />
          <button
            type="button"
            onClick={handleSend}
            disabled={!email || sendMutation.isPending}
            className={cn(
              "flex items-center gap-1.5 h-8 px-3 text-xs border border-[--nuwa-border] transition-colors",
              email && !sendMutation.isPending
                ? "text-[--nuwa-fg-muted] hover:text-[--nuwa-accent] hover:border-[--nuwa-accent] cursor-pointer"
                : "text-[--nuwa-fg-subtle] cursor-not-allowed",
            )}
          >
            {sendMutation.isPending ? (
              <CircleNotch size={12} className="animate-spin" />
            ) : (
              <PaperPlaneTilt size={12} />
            )}
          </button>
        </div>
        <p className="text-[10px] text-[--nuwa-fg-subtle]">
          {t("invite.pendingSlots", {
            used: invite.pending_email_count,
            max: invite.max_pending_emails,
          })}
        </p>
      </div>

      {/* ── 邀请记录 (滚动) ── */}
      <div className="flex-1 overflow-y-auto">
        {invite.records.length === 0 ? (
          <p className="text-xs text-[--nuwa-fg-subtle] text-center py-8">{t("invite.noRecords")}</p>
        ) : (
          invite.records.map((r, i) => (
            <div
              key={`${r.invitee_email}-${i}`}
              className="flex items-center justify-between px-4 py-2.5 border-b border-[--nuwa-border] last:border-b-0"
            >
              <span className="text-xs text-[--nuwa-fg-muted] truncate max-w-[60%]">
                {r.invitee_email || "Link invite"}
              </span>
              <span
                className={cn(
                  "text-[10px]",
                  r.status === "completed" ? "text-[--nuwa-success]" : "text-[--nuwa-fg-subtle]",
                )}
              >
                {r.status === "completed" ? t("invite.record.completed") : t("invite.record.pending")}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*                       可编辑 Display Name                            */
/* ------------------------------------------------------------------ */

function EditableDisplayName({
  value,
  onSave,
}: {
  value: string;
  onSave: (v: string) => void;
}) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  useEffect(() => { setDraft(value); }, [value]);

  const commit = useCallback(() => {
    const trimmed = draft.trim();
    if (trimmed && trimmed !== value) onSave(trimmed);
    setEditing(false);
  }, [draft, value, onSave]);

  if (editing) {
    return (
      <div className="flex items-center gap-1.5">
        <input
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value.slice(0, 100))}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit();
            if (e.key === "Escape") setEditing(false);
          }}
          className="h-7 px-2 text-sm bg-transparent border border-[--nuwa-border] text-[--nuwa-fg] outline-none focus:border-[--nuwa-accent] transition-colors"
          placeholder="Display name"
        />
        <button type="button" onClick={commit} className="text-[--nuwa-success] cursor-pointer">
          <Check size={14} />
        </button>
        <button type="button" onClick={() => setEditing(false)} className="text-[--nuwa-fg-subtle] cursor-pointer">
          <X size={14} />
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setEditing(true)}
      className="flex items-center gap-1.5 group cursor-pointer"
    >
      <span className={cn("text-sm", value ? "text-[--nuwa-fg]" : "text-[--nuwa-fg-subtle] italic")}>
        {value || t("dashboard.setDisplayName")}
      </span>
      <PencilSimple size={12} className="text-[--nuwa-fg-subtle] opacity-0 group-hover:opacity-100 transition-opacity" />
    </button>
  );
}

/* ------------------------------------------------------------------ */
/*                       DashboardPage                                 */
/* ------------------------------------------------------------------ */

function DashboardPage() {
  const { t } = useTranslation();
  const { data, isLoading } = useCredits();
  const { data: txData, isLoading: txLoading } = useTransactions(30);
  const { data: actData, isLoading: actLoading } = useActivity();
  const { user, logout } = useAuth();
  const profileMutation = useUpdateProfile();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [handleDialogOpen, setHandleDialogOpen] = useState(false);
  const [bugReportOpen, setBugReportOpen] = useState(false);

  // ── 支付结果: 刷新用户数据 + toast ──
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const payment = params.get("payment");
    if (payment === "success") {
      queryClient.invalidateQueries({ queryKey: ["user", "me"] });
      queryClient.invalidateQueries({ queryKey: ["user", "transactions"] });
      toast.success(t("pricing.paymentSuccess"));
    } else if (payment === "cancel") {
      toast.error(t("pricing.paymentCancelled"));
    }
    if (payment) {
      navigate({ to: "/dashboard", replace: true });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!data?.user) return null;

  const { credits, plan } = data;

  const copyAddress = () => {
    if (user?.wallet_address) {
      navigator.clipboard.writeText(user.wallet_address);
      toast.success(t("dashboard.addressCopied"));
    }
  };

  const handleSaveDisplayName = (name: string) => {
    profileMutation.mutate({ display_name: name }, {
      onSuccess: (res) => {
        if (res.success) toast.success(t("dashboard.displayNameUpdated"));
        else toast.error(res.reason || "Failed");
      },
    });
  };

  return (
    <div className="flex h-full flex-col gap-3 md:gap-4 overflow-y-auto md:overflow-hidden">

      {/* ── Handle Claim Dialog ──────────────────────────────── */}
      <HandleClaimDialog
        open={handleDialogOpen}
        onOpenChange={setHandleDialogOpen}
        currentHandle={data.user.username}
      />

      {/* ── Bug Report Dialog ────────────────────────────────── */}
      <BugReportDialog open={bugReportOpen} onOpenChange={setBugReportOpen} />

      {/* ── 上部: Profile + Stats ── shrink-0 ────────────────── */}
      {/* 移动端: Profile 全宽 + Credits/Plan 并排; 桌面: 三栏 */}
      <div className="shrink-0 flex flex-col md:grid md:grid-cols-[1fr_auto_auto] gap-3 md:gap-4">

        {/* ── Profile Box ─────────────────────────────────────── */}
        <div className="border border-[--nuwa-border] bg-[--nuwa-bg-elevated] px-3 py-2 md:p-4 flex flex-col gap-2 md:gap-3">
          <div className="space-y-1.5">
            <EditableDisplayName
              value={data.user.display_name || ""}
              onSave={handleSaveDisplayName}
            />
            {/* ── ID 复制 (流式布局, 不再 absolute) ── */}
            <button
              type="button"
              onClick={() => { navigator.clipboard.writeText(data.user.id); toast.success(t("dashboard.idCopied")); }}
              className="flex items-center gap-1 text-[10px] text-[--nuwa-fg-subtle] font-mono hover:text-[--nuwa-fg] transition-colors cursor-pointer"
            >
              {data.user.id}
              <Copy size={10} />
            </button>
            {data.user.username ? (
              <span className="flex items-center gap-1.5 text-xs text-[--nuwa-fg-muted]">
                <At size={14} className="text-[--nuwa-fg-subtle]" />
                {data.user.username}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setHandleDialogOpen(true)}
                className="flex items-center gap-1.5 group cursor-pointer"
              >
                <At size={14} className="text-[--nuwa-fg-subtle]" />
                <span className="text-xs text-[--nuwa-fg-subtle] italic">{t("dashboard.claimHandle")}</span>
                <PencilSimple size={10} className="text-[--nuwa-fg-subtle] opacity-0 group-hover:opacity-100 transition-opacity" />
              </button>
            )}
          </div>
          <div className="mt-auto flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-3">
              {user?.email && (
                <span className="flex items-center gap-1 text-xs text-[--nuwa-fg-muted]">
                  <EnvelopeSimple size={12} />
                  {user.email}
                </span>
              )}
              {!user?.email && user?.wallet_address && (
                <button
                  type="button"
                  onClick={copyAddress}
                  className="flex items-center gap-1 text-xs text-[--nuwa-fg-muted] hover:text-[--nuwa-fg] transition-colors cursor-pointer"
                >
                  <Wallet size={12} />
                  {user.wallet_address.slice(0, 6)}...{user.wallet_address.slice(-4)}
                  <Copy size={10} />
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setBugReportOpen(true)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[--nuwa-border]",
                  "text-[--nuwa-fg-muted] hover:text-[--nuwa-fg] hover:border-[--nuwa-fg-subtle]",
                  "transition-colors cursor-pointer",
                )}
              >
                <Bug size={14} />
                {t("bugReport.trigger")}
              </button>
              <button
                type="button"
                onClick={logout}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[--nuwa-border]",
                  "text-[--nuwa-fg-muted] hover:text-[--nuwa-error] hover:border-[--nuwa-error]",
                  "transition-colors cursor-pointer",
                )}
              >
                <SignOut size={14} />
                {t("auth.signOut")}
              </button>
            </div>
          </div>
        </div>

        {/* ── Credits + Plan: 移动端并排, 桌面各自独立 ── */}
        <div className="grid grid-cols-2 md:contents gap-3">

          {/* ── Credits Box ───────────────────────────────────── */}
          <div className="flex flex-col border border-[--nuwa-border] bg-[--nuwa-bg-elevated] px-3 py-2 md:p-4 w-full md:w-52 gap-2 md:gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[--nuwa-fg-muted] font-medium">{t("dashboard.credits")}</span>
              <CoinVertical size={14} className="text-[--nuwa-fg-subtle]" />
            </div>
            <p className="text-xl md:text-2xl font-semibold text-[--nuwa-fg]">{credits.balance}</p>
            {credits.daily_quota > 0 && (
              <div>
                <div className="flex justify-between text-[10px] text-[--nuwa-fg-subtle] mb-1">
                  <span>{t("dashboard.daily")}</span>
                  <span>{credits.daily_used} / {credits.daily_quota}</span>
                </div>
                <ProgressBar value={credits.daily_used} max={credits.daily_quota} />
              </div>
            )}
            <button
              type="button"
              onClick={() => usePricingStore.getState().openPricing()}
              className={cn(
                "mt-auto flex items-center justify-center gap-1.5 w-full py-1.5 text-xs border transition-colors cursor-pointer",
                credits.balance === 0
                  ? "border-red-500/60 dark:border-red-400/60 text-red-500 dark:text-red-400 hover:bg-red-500/10 animate-[nuwa-btn-glow_2s_ease-in-out_infinite]"
                  : "border-[--nuwa-border] text-[--nuwa-fg-muted] hover:text-[--nuwa-fg] hover:border-[--nuwa-fg-subtle]",
              )}
            >
              <CoinVertical size={12} weight="bold" />
              <span className="truncate">{t("pricing.buyCredits")}</span>
            </button>
          </div>

          {/* ── Plan Box (含订阅管理) ──────────────────────── */}
          <SubscriptionManager plan={plan} />
        </div>
      </div>

      {/* ── 下部: Transactions + Activity + Invite ── flex-1 三栏 */}
      {/* 移动端: 每张卡片 min-h-[250px] 保证不坍缩; 桌面: flex-1 填满剩余 */}
      <div className="min-h-0 flex-1 grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">

        {/* ── 左栏: Credit Transactions ───────────────────────── */}
        <div className="flex flex-col min-h-[250px] md:min-h-0 border border-[--nuwa-border] bg-[--nuwa-bg-elevated] overflow-hidden">
          <div className="shrink-0 flex items-center justify-between px-3 py-2 md:px-4 md:py-3 border-b border-[--nuwa-border]">
            <div className="flex items-center gap-2">
              <CoinVertical size={14} className="text-[--nuwa-fg-subtle]" />
              <span className="text-xs text-[--nuwa-fg-muted] font-medium">{t("dashboard.transactions")}</span>
            </div>
            {txData && <span className="text-[10px] text-[--nuwa-fg-subtle]">{txData.total}</span>}
          </div>
          <div className="flex-1 overflow-y-auto">
            {txLoading ? (
              <div className="flex justify-center py-8"><Spinner size="sm" /></div>
            ) : !txData?.items.length ? (
              <p className="text-xs text-[--nuwa-fg-subtle] text-center py-8">{t("dashboard.noTransactions")}</p>
            ) : (
              txData.items.map((tx) => (
                <div key={tx.id} className="flex items-center gap-3 px-4 py-2.5 border-b border-[--nuwa-border] last:border-b-0">
                  <div className={cn(
                    "flex items-center justify-center w-5 h-5",
                    tx.type === "credit_add" ? "text-[--nuwa-success]" : "text-[--nuwa-error]",
                  )}>
                    {tx.type === "credit_add" ? <ArrowDown size={12} /> : <ArrowUp size={12} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-[--nuwa-fg] truncate">
                      {tx.type === "credit_add"
                        ? t("dashboard.creditAdded")
                        : (REASON_KEYS[tx.deduct_reason ?? ""] ? t(REASON_KEYS[tx.deduct_reason ?? ""]) : tx.deduct_reason || t("dashboard.creditUsed"))}
                    </p>
                    <p className="text-[10px] text-[--nuwa-fg-subtle]">
                      {new Date(tx.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                  <span className={cn(
                    "text-xs font-medium tabular-nums",
                    tx.type === "credit_add" ? "text-[--nuwa-success]" : "text-[--nuwa-error]",
                  )}>
                    {tx.type === "credit_add" ? "+" : "−"}{Math.abs(tx.amount)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* ── 中栏: Recent Activity ───────────────────────────── */}
        <div className="flex flex-col min-h-[250px] md:min-h-0 border border-[--nuwa-border] bg-[--nuwa-bg-elevated] overflow-hidden">
          <div className="shrink-0 flex items-center justify-between px-3 py-2 md:px-4 md:py-3 border-b border-[--nuwa-border]">
            <div className="flex items-center gap-2">
              <Lightning size={14} className="text-[--nuwa-fg-subtle]" />
              <span className="text-xs text-[--nuwa-fg-muted] font-medium">{t("dashboard.recentActivity")}</span>
            </div>
            {actData && <span className="text-[10px] text-[--nuwa-fg-subtle]">{actData.items.length}</span>}
          </div>
          <div className="flex-1 overflow-y-auto">
            {actLoading ? (
              <div className="flex justify-center py-8"><Spinner size="sm" /></div>
            ) : !actData?.items.length ? (
              <p className="text-xs text-[--nuwa-fg-subtle] text-center py-8">{t("dashboard.noActivity")}</p>
            ) : (
              actData.items.map((item, i) => {
                const Icon = ACTIVITY_ICONS[item.type] || Lightning;
                const labelKey = `dashboard.activity.${item.type}`;
                const label = t(labelKey, { defaultValue: item.type });
                return (
                  <button
                    key={`${item.type}-${i}`}
                    type="button"
                    onClick={() => navigate({ to: item.link })}
                    className="w-full flex items-center gap-3 px-4 py-2.5 border-b border-[--nuwa-border] last:border-b-0 hover:bg-[--nuwa-bg-elevated]/50 transition-colors cursor-pointer text-left"
                  >
                    <div className="flex items-center justify-center w-5 h-5 text-[--nuwa-fg-subtle]">
                      <Icon size={14} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-[--nuwa-fg] truncate">{item.title}</p>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-[--nuwa-accent]">{label}</span>
                        {item.subtitle && (
                          <span className="text-[10px] text-[--nuwa-fg-subtle]">· {item.subtitle}</span>
                        )}
                      </div>
                    </div>
                    <p className="text-[10px] text-[--nuwa-fg-subtle] shrink-0">
                      {new Date(item.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* ── 右栏: Invite ────────────────────────────────────── */}
        <InviteSection />
      </div>
    </div>
  );
}
