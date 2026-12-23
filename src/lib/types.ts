export type User = { id: number; email: string; created_at: string; is_admin: boolean };

export type Transaction = {
  id: number;
  date: string;
  raw_description: string;
  merchant_clean: string;
  amount: number;
  currency: string;
  category: string | null;
  confidence: number | null;
  source: "rule" | "rag" | "llm" | "user" | null;
  needs_review: boolean;
  model: string | null;
  import_id: number | null;
};

export type Category = { name: string; is_income: boolean };

export type Summary = {
  months: string[];
  month: string | null;
  currency: string;
  by_category: { category: string; total: number }[];
  trend: { month: string; spending: number; income: number }[];
  totals: { income: number; spending: number; transactions: number; needs_review: number } | null;
};

export type Anomaly = {
  id: number;
  transaction_id: number | null;
  month: string;
  type: string;
  severity: "high" | "medium" | "low";
  score: number;
  details: Record<string, unknown>;
  dismissed: boolean;
  explanation: string | null;
  model: string | null;
  rule_text: string;
};

export type Insight = {
  month: string;
  status: "queued" | "running" | "done" | "failed";
  narrative: string;
  validated: boolean;
  rejected_for: string | null;
  model: string | null;
  facts: Record<string, unknown>;
  error: string | null;
  created_at: string;
};

export type ColumnMapping = {
  date: string;
  description: string;
  amount?: string | null;
  debit?: string | null;
  credit?: string | null;
  currency?: string | null;
  date_format?: string | null;
  dayfirst?: boolean | null;
  negate_amount?: boolean;
};

export type ImportPreview = { columns: string[]; mapping: ColumnMapping | null; sample: Record<string, string>[] };

export type ImportJob = {
  id: number;
  filename: string;
  rows: number;
  inserted: number;
  duplicates: number;
  status: "queued" | "running" | "done" | "failed";
  progress: number;
  error: string | null;
};

export type Rule = { id: number; pattern: string; category: string; priority: number };

export type CallStats = {
  key: string;
  calls: number;
  ok: number;
  invalid: number;
  errors: number;
  avg_ms: number | null;
  p95_ms: number | null;
  prompt_tokens: number;
  output_tokens: number;
  tokens_per_s: number | null;
  items: number;
};

export type LlmOverview = {
  days: number;
  since: string;
  provider: string;
  models: Record<string, string>;
  totals: CallStats;
  by_model: CallStats[];
  by_purpose: CallStats[];
  daily: { date: string; calls: number; failed: number; output_tokens: number }[];
  recent_failures: { created_at: string; purpose: string; model: string; status: string; error: string | null; latency_ms: number }[];
  categorization: { total: number; by_source: Record<string, number>; needs_review: number; llm_avg_confidence: number | null; by_model: Record<string, number> };
  reports: { done: number; validated: number; template: number; failed: number; explanations_ai: number; explanations_template: number };
  users: { email: string; transactions: number; llm_rows: number; reports: number }[];
  user_count: number;
};

export type AppNotification = {
  id: number;
  kind: "report_ready" | "report_failed" | "import_done" | "import_failed" | string;
  title: string;
  body: string;
  link: string | null;
  read: boolean;
  created_at: string;
};

export type NotificationList = { unread: number; items: AppNotification[] };

export type AskResult = {
  question: string;
  sql: string | null;
  columns: string[];
  rows: (string | number | null)[][];
  truncated: boolean;
  model: string;
  attempts: number;
  error: string | null;
};

export type SchemaSqlResult = {
  question: string;
  sql: string | null;
  tables_sql: string | null;
  checked: boolean;
  model: string;
  attempts: number;
  error: string | null;
};
