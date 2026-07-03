/**
 * [INPUT]: 依赖 @tanstack/react-router，@/stores/auth-store，@/components/ui/navigation/navbar，
 *          @/components/dashboard/pricing-dialog 的 GlobalPricingDialog,
 *          @/hooks/use-credits, @/stores/pricing-store, react 的 useEffect/useRef,
 *          react-i18next 的 useTranslation
 * [OUTPUT]: 对外提供 /_authenticated 布局路由 (认证守卫 + 导航栏 + 全局付费弹窗 + CreditWatcher)
 * [POS]: routes 的认证层布局，保护所有需要登录的子路由
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import { useEffect, useRef } from "react";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "@/stores/auth-store";
import { Navbar } from "@/components/ui/navigation/navbar";
import { MobileTabBar } from "@/components/ui/navigation/mobile-tab-bar";
import { AppFooter } from "@/components/ui/navigation/footer";
import { GlobalPricingDialog } from "@/components/dashboard/pricing-dialog";
import { useCredits } from "@/hooks/use-credits";
import { usePricingStore } from "@/stores/pricing-store";

/* ── CreditWatcher: credit 耗尽时自动弹出充值弹窗 (每 session 一次) ─── */

const WATCHER_KEY = "nuwa-credit-watcher-shown";

function CreditWatcher() {
  const { t } = useTranslation();
  const { data } = useCredits();
  const shown = useRef(false);

  useEffect(() => {
    if (!data || shown.current) return;
    if (sessionStorage.getItem(WATCHER_KEY)) return;

    const { balance } = data.credits;
    if (balance === 0) {
      shown.current = true;
      sessionStorage.setItem(WATCHER_KEY, "1");
      usePricingStore.getState().openPricing(t("pricing.noCreditsLeft"));
    }
  }, [data, t]);

  return null;
}

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: () => {
    if (!useAuthStore.getState().isAuthenticated) {
      throw redirect({ to: "/login" });
    }
  },
  component: () => (
    <div className="flex h-dvh flex-col overflow-hidden bg-background p-2 gap-2 md:p-4 md:gap-4 pb-[calc(0.5rem+env(safe-area-inset-bottom))] md:pb-4">
      <div className="shrink-0 border border-[--nuwa-border] bg-[--nuwa-bg-elevated]">
        <Navbar />
      </div>
      {/* 画布: flex-1 自然填满 Navbar 以下空间, 子页面自行决定滚动 */}
      <main className="min-h-0 flex-1">
        <Outlet />
      </main>
      {/* 页脚: 法律声明 + 社交链接 (桌面端) */}
      <AppFooter />
      {/* 移动端底部 Tab Bar */}
      <MobileTabBar />
      {/* 全局付费弹窗 (任何页面均可通过 usePricingStore.openPricing() 触发) */}
      <GlobalPricingDialog />
      {/* credit 耗尽自动弹窗 (每 session 一次) */}
      <CreditWatcher />
    </div>
  ),
});
