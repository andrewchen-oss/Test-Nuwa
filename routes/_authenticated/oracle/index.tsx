/**
 * [INPUT]: 依赖 @tanstack/react-router, @/components/oracle/chat-container
 * [OUTPUT]: 对外提供 /_authenticated/oracle/ 路由 (Oracle 对话主页面, ?id= URL 同步, ?url= 自动创建会话)
 * [POS]: routes/_authenticated/oracle 的主页, 渲染 ChatContainer, search param 同步选中态, 支持从 Face Search 跳转
 * [PROTOCOL]: 变更时更新此头部, 然后检查 CLAUDE.md
 */

import { createFileRoute } from "@tanstack/react-router";
import { ChatContainer } from "@/components/oracle/chat-container";

interface OracleSearch {
  id?: string;
  url?: string;
  prompt?: string;
}

export const Route = createFileRoute("/_authenticated/oracle/")({
  validateSearch: (search: Record<string, unknown>): OracleSearch => ({
    id: typeof search.id === "string" ? search.id : undefined,
    url: typeof search.url === "string" ? search.url : undefined,
    prompt: typeof search.prompt === "string" ? search.prompt : undefined,
  }),
  component: OraclePage,
});

function OraclePage() {
  return <ChatContainer />;
}
