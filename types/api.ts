/**
 * [INPUT]: 无外部依赖，纯类型定义
 * [OUTPUT]: 对外提供 UserInfo/CreditInfo/PlanInfo/MeResponse/AuthResponse + ProfileOut/ProfileListResponse/ImportResult/EnrichJobOut + PeopleSearch 类型 + SignalOut/SignalListResponse 信号类型 + InvestigationOut/InvestigationEventOut 调查类型 + FaceSearchUploadResponse/FaceSearchPollResponse/FaceSearchMatch/FaceSearchHistoryItem/FaceSearchHistoryDetail/FaceSearchHistoryListResponse + ResearchListItem/ResearchDetail/ResearchReport/ResearchBlock/ResearchBlockItem/ResearchSourceTag/ResearchSource/ResearchListResponse + OracleSession/OracleSessionListItem/OracleMessage/OracleToolCallInfo/CreateOracleSessionResponse/OracleSessionDetail + InviteInfoResponse/InviteRecordOut/ClaimInviteResponse + PaymentOption/PaymentOptionsResponse/CryptoPurchaseResponse + StripePackageOut/StripePackagesResponse/CheckoutSessionResponse/PortalSessionOut/StripePortalResponse
 * [POS]: types 的 API 契约层，被 stores/hooks/lib 消费
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

// ─── User ────────────────────────────────────────────────────────────────────

export interface UserInfo {
  id: string;
  email: string | null;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  wallet_address: string;
  invite_code: string | null;
}

// ─── Credits ─────────────────────────────────────────────────────────────────

export interface CreditInfo {
  balance: number;
  daily_quota: number;
  daily_used: number;
  daily_remaining: number;
}

// ─── Plan ────────────────────────────────────────────────────────────────────

export interface PlanInfo {
  type: string;
  valid_until: string | null;
  status: string;  // "active" | "will_cancel" | "none"
}

// ─── Composite Responses ─────────────────────────────────────────────────────

export interface MeResponse {
  user: UserInfo;
  credits: CreditInfo;
  plan: PlanInfo;
}

export interface AuthResponse {
  token: string;
  user: UserInfo;
}

// ─── Credit Transactions ────────────────────────────────────────────────────

export interface CreditTransactionOut {
  id: string;
  amount: number;
  type: string;
  deduct_reason: string | null;
  created_at: string;
}

export interface CreditTransactionListResponse {
  items: CreditTransactionOut[];
  total: number;
}

// ─── Handle ─────────────────────────────────────────────────────────────────

export interface HandleCheckResponse {
  handle: string;
  available: boolean;
  reason: string | null;
}

export interface ProfileUpdateResponse {
  success: boolean;
  display_name: string | null;
  handle: string | null;
  reason: string | null;
}

// ─── Activity ───────────────────────────────────────────────────────────────

export interface ActivityItem {
  type: string;
  title: string;
  subtitle: string | null;
  link: string;
  created_at: string;
}

export interface ActivityListResponse {
  items: ActivityItem[];
}

// ─── Profiles ──────────────────────────────────────────────────────────────
// 扁平化设计: 基本信息 + Apollo 充实数据 + 关系元数据 (source/connected_on) 合一

export interface ProfileOut {
  id: string;
  // ── 基本信息 ──────────────────────────────────────────────────────
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  title: string | null;
  current_company: string | null;
  linkedin_url: string | null;
  // ── Apollo Enrich ─────────────────────────────────────────────────
  apollo_id: string | null;
  headline: string | null;
  photo_url: string | null;
  email_status: string | null;
  twitter_url: string | null;
  github_url: string | null;
  facebook_url: string | null;
  company_domain: string | null;
  organization_id: string | null;
  // ── 地理 ──────────────────────────────────────────────────────────
  city: string | null;
  state: string | null;
  country: string | null;
  street_address: string | null;
  postal_code: string | null;
  time_zone: string | null;
  // ── 职能 ──────────────────────────────────────────────────────────
  industry: string | null;
  seniority: string | null;
  departments: string[] | null;
  subdepartments: string[] | null;
  functions: string[] | null;
  // ── 意向 ──────────────────────────────────────────────────────────
  intent_strength: string | null;
  // ── 结构化 ────────────────────────────────────────────────────────
  employment_history: unknown[] | null;
  education: unknown[] | null;
  organization_data: Record<string, unknown> | null;
  // ── AI 总结 ────────────────────────────────────────────────────────
  ai_summary: string | null;
  // ── 状态 ──────────────────────────────────────────────────────────
  enrichment_status: string | null;
  enriched_at: string | null;
  // ── 信号汇总 ──────────────────────────────────────────────────────
  signal_count: number;
  max_severity: string;
  investigated_at: string | null;
  // ── 关系元数据 (from user_profiles join) ───────────────────────────
  source: string;
  connected_on: string | null;
  created_at: string;
}

export interface ProfileListResponse {
  items: ProfileOut[];
  total: number;
  page: number;
  size: number;
}

export interface ImportResult {
  imported: number;
  skipped: number;
  updated: number;
}

export interface EnrichJobOut {
  id: string;
  status: string;
  total_count: number;
  completed_count: number;
  failed_count: number;
}

// ─── Apollo People Search ───────────────────────────────────────────────────

export interface PeopleSearchRequest {
  raw_query?: string;  // 自然语言, 后端 LLM 解析
  person_titles?: string[];
  person_seniorities?: string[];
  person_locations?: string[];
  q_organization_domains_list?: string[];
  organization_num_employees_ranges?: string[];
  q_keywords?: string;
  include_similar_titles?: boolean;
  page?: number;
  per_page?: number;
  history_id?: string;  // 回放历史时传入, 跳过重复存储
}

export interface ApolloPersonResult {
  apollo_id: string;
  first_name: string | null;
  last_name: string | null;
  title: string | null;
  headline: string | null;
  linkedin_url: string | null;
  photo_url: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  seniority: string | null;
  departments: string[] | null;
  organization_name: string | null;
  organization_domain: string | null;
  organization_industry: string | null;
  organization_employee_count: number | null;
  already_in_hub: boolean;
}

export interface PeopleSearchResponse {
  people: ApolloPersonResult[];
  total_entries: number;
  page: number;
  per_page: number;
  has_more: boolean;
  parsed_dimensions: Record<string, unknown> | null;
  history_id: string | null;
}

// ─── Search History ──────────────────────────────────────────────────────────

export interface SearchHistoryItem {
  id: string;
  query: string;
  search_params: Record<string, unknown> | null;
  parsed_dimensions: Record<string, unknown> | null;
  result_count: number;
  loaded_pages: number;
  created_at: string;
}

export interface SearchHistoryListResponse {
  data: SearchHistoryItem[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    total_pages: number;
  };
}

export interface ApolloImportRequest {
  people: ApolloPersonResult[];
  auto_enrich: boolean;
}

export interface ApolloImportResult {
  imported: number;
  skipped: number;
  enriched: number;
}

// ─── Signals ────────────────────────────────────────────────────────────────

export interface SignalOut {
  id: string;
  profile_id: string;
  phase: "identity" | "footprint" | "compliance" | "company" | "network";
  signal_type: string;
  severity: "low" | "medium" | "high" | "critical";
  confidence: number;
  title: string;
  evidence: Record<string, unknown> | null;
  source: string;
  created_at: string;
}

export interface SignalListResponse {
  signals: SignalOut[];
  signal_count: number;
  max_severity: string;
}

// ─── Investigation ──────────────────────────────────────────────────────────

export interface InvestigationEventOut {
  seq: number;
  event_type: string;
  detector: string | null;
  level: "info" | "success" | "warning" | "error" | null;
  text: string | null;
  data: Record<string, unknown> | null;
  created_at: string;
}

export interface InvestigationOut {
  id: string;
  profile_id: string;
  status: "running" | "completed" | "failed";
  detector_count: number;
  signal_count: number;
  max_severity: string;
  elapsed_ms: number | null;
  started_at: string;
  completed_at: string | null;
  events?: InvestigationEventOut[];
}

// ─── Face Search ───────────────────────────────────────────────────────────

export interface FaceSearchUploadResponse {
  id_search: string;
  history_id: string;
  message: string;
}

export interface FaceSearchPollResponse {
  status: "PENDING" | "SUCCESS" | "FAILED";
  data: string | FaceSearchMatch[];
  progress?: string;
}

export interface FaceSearchMatch {
  base64: string;
  score: number;
  url: string;
  image_url?: string;
}

export interface FaceSearchHistoryItem {
  id: string;
  search_image_url: string;
  result_count: number;
  created_at: string;
}

export interface FaceSearchHistoryDetail {
  id: string;
  search_image_url: string;
  facecheck_results: FaceSearchMatch[] | null;
  created_at: string;
}

export interface FaceSearchHistoryListResponse {
  success: boolean;
  data: FaceSearchHistoryItem[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    total_pages: number;
  };
}

// ─── Deep Research ─────────────────────────────────────────────────────────

export interface ResearchListItem {
  id: string;
  input: string;
  model: "mini" | "pro" | "auto";
  status: "pending" | "in_progress" | "completed" | "failed";
  is_cached: boolean;
  created_at: string;
  completed_at: string | null;
}

export interface ResearchDetail extends ResearchListItem {
  content: string | null;
  report: ResearchReport | null;
  sources: ResearchSource[] | null;
  error: string | null;
  response_time: number | null;
  source_research_id: string | null;
  thumbs_up_count: number;
  is_thumbed_up: boolean;
}

export interface ResearchReport {
  identity: {
    name: string;
    title: string;
    avatarUrl: string;
    locations: string[];
    links: { platform: string; url: string }[];
  };
  summary: {
    text: string;
    sourceTags: ResearchSourceTag[];
  }[];
  blocks: ResearchBlock[];
}

export interface ResearchBlock {
  type: "timeline" | "education" | "projects" | "writing" | "list";
  title: string;
  items: ResearchBlockItem[];
}

export interface ResearchBlockItem {
  role?: string;
  organization?: string;
  startDate?: string;
  endDate?: string;
  description?: string;
  name?: string;
  title?: string;
  url?: string;
  date?: string;
  platform?: string;
  text?: string;
  sourceTags?: ResearchSourceTag[];
}

export interface ResearchSourceTag {
  label: string;
  url: string;
  extraCount?: number;
}

export interface ResearchSource {
  label: string;
  url: string;
}

export interface ResearchListResponse {
  researches: ResearchListItem[];
}

// ─── Oracle ────────────────────────────────────────────────────────────────

export interface OracleSession {
  id: string;
  profile_id: string;
  title: string | null;
  status: "active" | "archived";
  created_at: string;
  updated_at: string;
}

export interface OracleSessionListItem {
  id: string;
  title: string | null;
  profile_photo_url: string | null;
  profile_name: string | null;
  profile_company: string | null;
  created_at: string;
  updated_at: string;
}

export interface OracleMessage {
  id: string;
  seq: number;
  role: "user" | "assistant" | "tool";
  content: string | null;
  tool_calls: OracleToolCallInfo[] | null;
  thinking: string | null;
  created_at: string;
}

export interface OracleToolCallInfo {
  name: string;
  args: Record<string, unknown>;
  result_summary: string;
}

export interface CreateOracleSessionResponse {
  session: OracleSession;
  profile: ProfileOut;
}

export interface OracleSessionDetail {
  session: OracleSession;
  messages: OracleMessage[];
  profile: ProfileOut;
}

// ─── Invite ──────────────────────────────────────────────────────────────────

export interface InviteRecordOut {
  invitee_email: string | null;
  status: string;
  created_at: string;
  completed_at: string | null;
}

export interface InviteInfoResponse {
  invite_code: string;
  invite_link: string;
  total_invited: number;
  pending_email_count: number;
  max_pending_emails: number;
  records: InviteRecordOut[];
}

export interface ClaimInviteResponse {
  success: boolean;
  credits_awarded: number;
  reason: string | null;
}

// ─── Crypto Payment ─────────────────────────────────────────────────────────

export interface PaymentOption {
  chain_type: string;
  coin: string;
  cashier_address: string;
  contract_address: string | null;
}

export interface PaymentOptionsResponse {
  chains: PaymentOption[];
}

export interface CryptoPurchaseResponse {
  success: boolean;
  credits_awarded: number;
  message: string;
}

// ─── Stripe ──────────────────────────────────────────────────────────────────

export interface StripePackageOut {
  id: number;
  stripe_price_id: string;
  duration: number | null;
  credit: number;
  price: number;
  actual_price: number;
  discount: number;
  plan: string;
  daily_credit_quota: number;
  memo: string | null;
  en_memo: string | null;
  original_price: number | null;
  single_credit_price: number | null;
}

export interface StripePackagesResponse {
  credit_packages: StripePackageOut[];
  subscription_packages: StripePackageOut[];
}

export interface CheckoutSessionResponse {
  url: string | null;
  session_id: string | null;
  upgraded?: boolean;
  plan?: string | null;
}

export interface PortalSessionOut {
  stripe_checkout_session_id: string;
  url: string;
  status: string;
}

export interface StripePortalResponse {
  portal_sessions: PortalSessionOut[];
}
