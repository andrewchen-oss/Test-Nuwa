# stores/

> L2 | 父级: /CLAUDE.md

## 成员清单

- `auth-store.ts`: Zustand 认证状态，persist 到 localStorage (key: nuwa-auth)，提供 token/user/isAuthenticated/setAuth/logout
- `pricing-store.ts`: Zustand 付费弹窗全局状态，提供 open/reason/openPricing/closePricing，被 pricing-dialog + api interceptor + 各功能页消费

[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
