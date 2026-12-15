"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";

import { RuleDialog } from "@/components/RuleDialog";
import { SourceLegend, TransactionTable } from "@/components/TransactionTable";
import { Alert, Button, ButtonLink, EmptyState, Loading, PageHeader, inputClass } from "@/components/ui";
import { api } from "@/lib/api";
import { monthName } from "@/lib/format";
import type { Category, Summary, Transaction } from "@/lib/types";

const PAGE = 50;

function Transactions() {
  const router = useRouter();
  const params = useSearchParams();
  const month = params.get("month") ?? "";
  const category = params.get("category") ?? "";
  const review = params.get("review") === "1";
  const page = Math.max(0, Number(params.get("page") ?? 0));

  const [months, setMonths] = useState<string[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [data, setData] = useState<{ query: string; rows: Transaction[] } | null>(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<Summary>("/stats/summary").then((s) => setMonths([...s.months].reverse())).catch(() => null);
    api<Category[]>("/categories").then(setCategories).catch(() => null);
  }, []);

  const query = useMemo(() => {
    const q = new URLSearchParams({ limit: String(PAGE), offset: String(page * PAGE) });
    if (month) q.set("month", month);
    if (category) q.set("category", category);
    if (review) q.set("needs_review", "true");
    return q.toString();
  }, [month, category, review, page]);

  useEffect(() => {
    let stop = false;
    api<Transaction[]>(`/transactions?${query}`)
      .then((rows) => { if (!stop) setData({ query, rows }); })
      .catch((e) => { if (!stop) setError(e.message); });
    return () => { stop = true; };
  }, [query]);
  const rows = data?.query === query ? data.rows : null; // null while the new query loads

  function setParam(changes: Record<string, string | null>) {
    const q = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) {
      if (v) q.set(k, v);
      else q.delete(k);
    }
    if (!("page" in changes)) q.delete("page");
    router.replace(`/transactions?${q}`);
  }

  // shortcut: search filters the loaded page only; add a backend `q` parameter if users need full-text search
  const shown = useMemo(() => {
    const s = search.trim().toLowerCase();
    return !rows || !s ? rows : rows.filter((t) => `${t.merchant_clean} ${t.raw_description}`.toLowerCase().includes(s));
  }, [rows, search]);

  const update = (t: Transaction) =>
    setData((d) => (d ? { ...d, rows: d.rows.map((x) => (x.id === t.id ? t : x)) } : d));

  return (
    <>
      <PageHeader
        title="Transactions"
        subtitle={month ? monthName(month) : "All months, newest first"}
        actions={<><RuleDialog categories={categories} /><ButtonLink href="/import">Import CSV</ButtonLink></>}
      />
      <div role="search" className="flex flex-wrap items-center gap-2.5">
        <label className="flex min-w-60 flex-[1_1_260px] items-center gap-2.5 rounded-control border border-line-2 bg-surface px-3.5">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#55675F" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" strokeLinecap="round" /></svg>
          <span className="sr-only">Search merchants on this page</span>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search merchants" className="h-11 flex-1 bg-transparent text-sm focus:outline-none" />
        </label>
        <select aria-label="Month" className={`${inputClass} w-auto text-sm`} value={month} onChange={(e) => setParam({ month: e.target.value })}>
          <option value="">All months</option>
          {months.map((m) => <option key={m} value={m}>{monthName(m, true)}</option>)}
        </select>
        <select aria-label="Category" className={`${inputClass} w-auto text-sm`} value={category} onChange={(e) => setParam({ category: e.target.value })}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.name}>{c.name}</option>)}
        </select>
        <div role="group" aria-label="Status" className="flex gap-1 rounded-xl bg-line-3 p-1">
          {[["All", false], ["Needs review", true]].map(([label, on]) => (
            <button key={String(label)} aria-pressed={review === on} onClick={() => setParam({ review: on ? "1" : null })}
              className={`h-9 rounded-[9px] px-3.5 text-[13px] ${review === on ? "bg-surface font-semibold text-primary" : "font-medium text-ink-2"}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {error ? <Alert>{error}</Alert> : !shown ? <Loading /> : shown.length === 0 ? (
        <EmptyState title={rows?.length ? "No merchant on this page matches" : "No transactions match these filters"}>
          {months.length === 0 ? <ButtonLink href="/import">Import a CSV</ButtonLink> : null}
        </EmptyState>
      ) : (
        <TransactionTable rows={shown} categories={categories} onSaved={update} />
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SourceLegend />
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" disabled={page === 0} onClick={() => setParam({ page: String(page - 1) })}>Previous</Button>
          <span className="num text-[13px] text-muted">Page {page + 1}</span>
          <Button variant="secondary" size="sm" disabled={(rows?.length ?? 0) < PAGE} onClick={() => setParam({ page: String(page + 1) })}>Next</Button>
        </div>
      </div>
    </>
  );
}

export default function TransactionsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Transactions />
    </Suspense>
  );
}
