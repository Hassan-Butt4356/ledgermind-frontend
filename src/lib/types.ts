export type User = { id: number; email: string; created_at: string };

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
