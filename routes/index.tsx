/**
 * [INPUT]: 依赖 @tanstack/react-router 的 createFileRoute/redirect，依赖 @/stores/auth-store
 * [OUTPUT]: 对外提供 / 路由 (根路径重定向)
 * [POS]: routes 的入口，已认证 → /face-search，未认证 → /login
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import { createFileRoute, redirect } from "@tanstack/react-router";
import { useAuthStore } from "@/stores/auth-store";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    if (useAuthStore.getState().isAuthenticated) {
      throw redirect({ to: "/face-search" });
    }
    throw redirect({ to: "/login" });
  },
});
