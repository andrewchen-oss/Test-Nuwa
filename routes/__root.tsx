/**
 * [INPUT]: 依赖 @tanstack/react-router，@tanstack/react-query，wagmi，@rainbow-me/rainbowkit，
 *          @/components/theme-provider，@/components/ui/feedback/toast，@/lib/icon-context，@/lib/wagmi
 * [OUTPUT]: 对外提供 Route (TanStack Router 根路由，包裹所有全局 Provider)
 * [POS]: routes 的根节点，是整个应用的 Provider 树入口
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import { Outlet, createRootRoute, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider } from "wagmi";
import { RainbowKitProvider } from "@rainbow-me/rainbowkit";
import { ThemeProvider } from "@/components/theme-provider";
import { NuwaToaster } from "@/components/ui/feedback/toast";
import { NuwaIconProvider } from "@/lib/icon-context";
import { wagmiConfig } from "@/lib/wagmi";
import { trackPageView } from "@/lib/analytics";

import "@rainbow-me/rainbowkit/styles.css";

// ─── Query Client ────────────────────────────────────────────────────────────

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 5 * 60 * 1000 } },
});

// ─── GA4 路由追踪 ────────────────────────────────────────────────────────────

function RouteTracker() {
  const router = useRouter();
  useEffect(() => {
    return router.subscribe("onResolved", ({ toLocation }) => {
      trackPageView(toLocation.pathname);
    });
  }, [router]);
  return null;
}

// ─── Root Route ──────────────────────────────────────────────────────────────

export const Route = createRootRoute({
  component: () => (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider>
          <ThemeProvider defaultTheme="system">
            <NuwaIconProvider>
              <RouteTracker />
              <Outlet />
              <NuwaToaster />
            </NuwaIconProvider>
          </ThemeProvider>
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  ),
});
