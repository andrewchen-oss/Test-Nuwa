/**
 * [INPUT]: 依赖 zustand 的 create/persist，依赖 @/types/api 的 UserInfo
 * [OUTPUT]: 对外提供 useAuthStore (token/user/isAuthenticated/setAuth/logout)
 * [POS]: stores 的认证状态管理，被 lib/api 和 hooks/use-auth 消费
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { UserInfo } from "@/types/api";

// ─── State Shape ─────────────────────────────────────────────────────────────

interface AuthState {
  token: string | null;
  user: UserInfo | null;
  isAuthenticated: boolean;
  setAuth: (token: string, user: UserInfo) => void;
  logout: () => void;
}

// ─── Store ───────────────────────────────────────────────────────────────────

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      isAuthenticated: false,
      setAuth: (token, user) => set({ token, user, isAuthenticated: true }),
      logout: () => set({ token: null, user: null, isAuthenticated: false }),
    }),
    { name: "nuwa-auth" }
  )
);
