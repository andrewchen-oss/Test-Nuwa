/**
 * [INPUT]: 依赖 @tanstack/react-router，react，@/components/ui/layout/glass-panel，
 *          @/components/ui/feedback/spinner，
 *          @/components/auth/google-login，@/components/auth/email-login，
 *          @/components/auth/wallet-connect，@/stores/auth-store，@/lib/api，
 *          @/hooks/use-invite 的 storeInviteRef，
 *          react-i18next 的 useTranslation
 * [OUTPUT]: 对外提供 /login 路由 (含 Google OAuth 回调处理 + 认证过渡 overlay + invite ref 捕获)
 * [POS]: routes 的登录页面，未认证用户的入口
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { GlassPanel } from "@/components/ui/layout/glass-panel";

import { Spinner } from "@/components/ui/feedback/spinner";
import { GoogleLogin } from "@/components/auth/google-login";
import { EmailLogin } from "@/components/auth/email-login";
import { WalletConnect } from "@/components/auth/wallet-connect";
import { useAuthStore } from "@/stores/auth-store";
import { api } from "@/lib/api";
import { storeInviteRef, consumeInviteRef } from "@/hooks/use-invite";
import { useTranslation } from "react-i18next";

type LoginSearch = { token?: string; success?: string; ref?: string };

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): LoginSearch => ({
    token: search.token != null ? String(search.token) : undefined,
    success: search.success != null ? String(search.success) : undefined,
    ref: search.ref != null ? String(search.ref) : undefined,
  }),
  beforeLoad: () => {
    if (useAuthStore.getState().isAuthenticated) {
      throw redirect({ to: "/face-search" });
    }
  },
  component: LoginPage,
});

function LoginPage() {
  const { t } = useTranslation();
  const { token, success, ref } = Route.useSearch();
  const setAuth = useAuthStore((s) => s.setAuth);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const navigate = useNavigate();

  // ── 捕获邀请码到 localStorage (跨重定向保持) ──────────────────────────────
  useEffect(() => {
    if (ref) storeInviteRef(ref);
  }, [ref]);

  // ── Google OAuth 回调处理 ─────────────────────────────────────────────────
  useEffect(() => {
    if (success === "true" && token) {
      api
        .get("/user/me", { headers: { Authorization: `Bearer ${token}` } })
        .then(({ data }) => {
          setAuth(token, data.user);
          const ref = consumeInviteRef();
          if (ref) api.post("/invite/claim", { invite_code: ref }).catch(() => {});
          navigate({ to: "/face-search" });
        })
        .catch(() => {
          navigate({ to: "/login" });
        });
    }
  }, [token, success, setAuth, navigate]);

  // ── 认证过渡态: setAuth → 路由切换的延迟用 overlay 覆盖 ─────────────────
  const isTransitioning =
    isAuthenticated || (success === "true" && !!token);

  if (isTransitioning) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-background">
        <Spinner size="lg" />
        <p className="text-caption text-[--nuwa-fg-muted]">
          {t("auth.signingIn")}
        </p>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4">
      {/* ── 微妙背景渐变 ──────────────────────────────────────────────── */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[--nuwa-accent-subtle] via-transparent to-transparent" />

      <GlassPanel variant="accent" className="relative w-full max-w-md p-8">
        {/* ── Header ──────────────────────────────────────────────────── */}
        <div className="mb-6 text-center">
          <h1 className="text-title">{t("auth.welcome")}</h1>
          <p className="mt-1 text-caption text-[--nuwa-fg-muted]">
            {t("auth.signInContinue")}
          </p>
        </div>

        {/* ── Auth Methods ──────────────────────────────────────────── */}
        <div className="space-y-4">
          <GoogleLogin />

          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-border" />
            <span className="shrink-0 text-caption text-[--nuwa-fg-muted]">{t("auth.or")}</span>
            <div className="h-px flex-1 bg-border" />
          </div>

          <EmailLogin />

          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-border" />
            <span className="shrink-0 text-caption text-[--nuwa-fg-muted]">{t("auth.orConnectWallet")}</span>
            <div className="h-px flex-1 bg-border" />
          </div>

          <WalletConnect />
        </div>
      </GlassPanel>
    </div>
  );
}
