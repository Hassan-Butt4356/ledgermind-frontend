"use client";

import { useCallback, useEffect, useState } from "react";

import { reviewChanged } from "@/components/AppShell";
import { JobProgress } from "@/components/JobProgress";
import { Alert, Button, Card, Chip, EmptyState, Icon, Loading, PageHeader, inputClass } from "@/components/ui";
import { api } from "@/lib/api";
import { money, shortDate } from "@/lib/format";
import type { Category, Transaction } from "@/lib/types";

export default function ReviewPage() {
  const [rows, setRows] = useState<Transaction[] | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [choice, setChoice] = useState<Record<number, string>>({});
  const [jobId, setJobId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    api<Transaction[]>("/transactions?needs_review=true&limit=500").then(setRows).catch((e) => setError(e.message));
  }, []);
  useEffect(() => {
    load();
    api<Category[]>("/categories").then(setCategories).catch(() => null);
  }, [load]);

  async function confirm(t: Transaction) {
    const category = choice[t.id] ?? t.category;
    if (!category) return;
    try {
      await api(`/transactions/${t.id}`, { method: "PATCH", json: { category } });
      setRows((r) => r?.filter((x) => x.id !== t.id) ?? null);
      reviewChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
    }
  }

  async function rerun() {
    setError(null);
    try {
      const { job_id } = await api<{ job_id: number }>("/transactions/recategorize", { method: "POST" });
      setJobId(job_id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start.");
    }
  }

  const onJobDone = useCallback(() => load(), [load]);

  return (
    <>
      <PageHeader
        title="Review queue"
        subtitle="Rows the categorizer was not sure about. Each answer you give is remembered for similar merchants."
        actions={<Button variant="secondary" onClick={rerun} disabled={jobId != null && rows == null}>{Icon.sparkle}Re-run the categorizer</Button>}
      />
      {error ? <Alert>{error}</Alert> : null}
      {jobId != null ? <Card><JobProgress jobId={jobId} onDone={onJobDone} /></Card> : null}
      {rows == null ? <Loading /> : rows.length === 0 ? (
        <EmptyState title="Nothing to review">
          <p className="text-sm text-muted">Every transaction has a confident category. New imports may add rows here.</p>
        </EmptyState>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((t) => (
            <li key={t.id}>
              <Card className="flex flex-wrap items-center gap-4 p-5">
                <div className="flex min-w-60 flex-1 flex-col gap-1">
                  <span className="font-semibold">{t.merchant_clean}</span>
                  <span className="truncate font-mono text-[11px] text-muted" title={t.raw_description}>{t.raw_description}</span>
                  <span className="num text-[13px] text-[#4a5d56]">
                    {shortDate(t.date)} · {t.amount > 0 ? "+" : "−"}{money(Math.abs(t.amount), { decimals: true })} {t.currency}
                  </span>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Chip tone="ai" className="self-start">{Icon.sparkle}
                    {t.category ? `Suggested: ${t.category}` : "No suggestion"}{t.confidence != null ? ` · ${Math.round(t.confidence * 100)}%` : ""}
                  </Chip>
                  {t.model ? <span className="font-mono text-[11px] text-muted">{t.model}</span> : null}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select aria-label={`Category for ${t.merchant_clean}`} className={`${inputClass} w-48 text-sm`}
                    value={choice[t.id] ?? t.category ?? ""} onChange={(e) => setChoice({ ...choice, [t.id]: e.target.value })}>
                    <option value="" disabled>Choose…</option>
                    {categories.map((c) => <option key={c.name}>{c.name}</option>)}
                  </select>
                  <Button onClick={() => confirm(t)} disabled={!(choice[t.id] ?? t.category)}>Confirm</Button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
