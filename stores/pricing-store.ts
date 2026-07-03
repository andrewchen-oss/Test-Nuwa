/**
 * [INPUT]: 依赖 zustand
 * [OUTPUT]: 对外提供 usePricingStore (open/close pricing dialog)
 * [POS]: stores 的付费弹窗全局状态, 被 pricing-dialog + api interceptor + 各功能页消费
 * [PROTOCOL]: 变更时更新此头部, 然后检查 CLAUDE.md
 */

import { create } from "zustand";

// ─── State Shape ─────────────────────────────────────────────────────────────

interface PricingState {
  open: boolean;
  reason: string | null;
  openPricing: (reason?: string) => void;
  closePricing: () => void;
}

// ─── Store ───────────────────────────────────────────────────────────────────

export const usePricingStore = create<PricingState>((set) => ({
  open: false,
  reason: null,
  openPricing: (reason) => set({ open: true, reason: reason ?? null }),
  closePricing: () => set({ open: false, reason: null }),
}));
