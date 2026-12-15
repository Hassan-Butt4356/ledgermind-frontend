"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

import { CategoryBars, TrendChart } from "@/components/charts";
import { reviewChanged } from "@/components/AppShell";
import { Alert, Button, ButtonLink, Card, Chip, EmptyState, Icon, Label, Loading, PageHeader, SeverityChip } from "@/components/ui";
import { ApiError, api } from "@/lib/api";
import { money, monthName, pctChange } from "@/lib/format";
import type { Anomaly, Insight, Summary } from "@/lib/types";

function Dashboard() {
  const router = useRouter();
  const month = useSearchParams().get("month");
  const [stats, setStats] = useState<Summary | null>(null);
  const [flags, setFlags] = useState<Anomaly[] | null>(null);
  const [report, setReport] = useState<Insight | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  const [version, setVersion] = useState(0);
  const reload = () => setVersion((v) => v + 1);

  useEffect(() => {
    let stop = false;
    (async () => {
      try {
        const s = await api<Summary>(`/stats/summary${month ? `?month=${month}` : ""}`);
        if (stop) return;
        setStats(s);
        if (!s.month) return;
        const [a, r] = await Promise.all([
          api<Anomaly[]>(`/anomalies?month=${s.month}`),
          api<Insight>(`/insights/${s.month}`).catch((e) => (e instanceof ApiError && e.status === 404 ? null : Promise.reject(e))),
        ]);
        if (stop) return;
        setFlags(a);
        setReport(r);
      } catch (e) {
        if (!stop) setError(e instanceof Error ? e.message : "Could not load the dashboard.");
      }
    })();
    return () => { stop = true; };
  }, [month, version]);

  async function runDetectors() {
    if (!stats?.month) return;
    setRunning(true);
    try {
      setFlags(await api<Anomaly[]>(`/anomalies/run?month=${stats.month}`, { method: "POST" }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not run the detectors.");
    } finally {
      setRunning(false);
    }
  }

  async function dismiss(id: number) {
    setFlags((f) => f?.filter((a) => a.id !== id) ?? null);
    await api(`/anomalies/${id}`, { method: "PATCH", json: { dismissed: true, allow: true } }).catch(reload);
  }

  if (error) return <Alert>{error}</Alert>;
  if (!stats) return <Loading label="Loading your dashboard…" />;
  if (!stats.month || !stats.totals) {
    return (
      <>
        <PageHeader title="Dashboard" />
        <EmptyState title="No transactions yet">
          <p className="text-sm text-muted">Import a bank statement (CSV) to see totals, charts and flagged payments.</p>
          <ButtonLink href="/import">{Icon.upload}Import CSV</ButtonLink>
        </EmptyState>
      </>
    );
  }

  const currency = stats.currency;
  const idx = stats.trend.findIndex((t) => t.month === stats.month);
  const prev = idx > 0 ? stats.trend[idx - 1] : undefined;
  const t = stats.totals;
  const spendChange = pctChange(t.spending, prev?.spending);
  const saved = t.income - t.spending;
  const surges = new Set((flags ?? []).filter((a) => a.type === "category_surge").map((a) => String(a.details.category)));

  return (
    <>
      <PageHeader
        title={monthName(stats.month)}
        subtitle={`${stats.months.length} month${stats.months.length === 1 ? "" : "s"} of data · ${t.transactions} transactions this month`}
        actions={
          <>
            <label className="flex h-11 items-center gap-2 rounded-control border border-line-2 bg-surface px-3.5">
              <Label>Month</Label>
              <select
                className="bg-transparent text-sm font-medium text-ink focus:outline-none"
                value={stats.month}
                onChange={(e) => router.replace(`/dashboard?month=${e.target.value}`)}
              >
                {[...stats.months].reverse().map((m) => <option key={m} value={m}>{monthName(m, true)}</option>)}
              </select>
            </label>
            <ButtonLink href="/import">Import CSV</ButtonLink>
          </>
        }
      />

      <section aria-label="Totals" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="flex flex-col gap-2.5">
          <Label>Income</Label>
          <span className="num text-[28px] font-semibold text-primary">{currency} {money(t.income)}</span>
          <span className="text-[13px] text-muted">{prev ? `${monthName(prev.month, true)}: ${money(prev.income)}` : "First month of data"}</span>
        </Card>
        <Card className="flex flex-col gap-2.5">
          <Label>Spending</Label>
          <span className="num text-[28px] font-semibold text-primary">{currency} {money(t.spending)}</span>
          <span className={`text-[13px] ${spendChange != null && spendChange > 0 ? "text-[#9a3412]" : "text-green-text"}`}>
            {spendChange == null ? "First month of data" : `${spendChange > 0 ? "▲" : "▼"} ${Math.abs(spendChange)}% vs ${monthName(prev!.month, true)}`}
          </span>
        </Card>
        <Card className="flex flex-col gap-2.5">
          <Label>{saved >= 0 ? "Saved" : "Overspent"}</Label>
          <span className={`num text-[28px] font-semibold ${saved >= 0 ? "text-green-text" : "text-high"}`}>{currency} {money(Math.abs(saved))}</span>
          <span className="text-[13px] text-muted">{t.income ? `${Math.round((saved / t.income) * 100)}% of income` : "No income this month"}</span>
        </Card>
        <Card className="flex flex-col gap-2.5">
          <Label>Needs review</Label>
          <span className="num text-[28px] font-semibold text-primary">{t.needs_review}</span>
          <Link href="/review" className="text-[13px] font-semibold text-green-text hover:underline">Open review queue →</Link>
        </Card>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          {stats.by_category.length ? <CategoryBars rows={stats.by_category} highlight={surges} currency={currency} /> : <p className="text-sm text-muted">No spending this month.</p>}
        </Card>
        <Card><TrendChart trend={stats.trend} current={stats.month} currency={currency} /></Card>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="flex flex-col gap-3 xl:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[17px] font-semibold">Flagged this month</h2>
            <Button variant="secondary" size="sm" onClick={runDetectors} disabled={running}>{running ? "Running…" : "Run detectors"}</Button>
          </div>
          {flags == null ? <Loading /> : flags.length === 0 ? (
            <p className="border-t border-line-3 pt-4 text-sm text-muted">Nothing flagged. Run the detectors after importing new transactions.</p>
          ) : (
            <ul>
              {flags.map((a) => (
                <li key={a.id} className="flex flex-wrap items-start gap-3.5 border-t border-line-3 py-3.5 sm:flex-nowrap">
                  <SeverityChip severity={a.severity} />
                  <div className="flex min-w-0 flex-1 basis-56 flex-col gap-1">
                    <span className="text-sm font-semibold">{flagTitle(a)}</span>
                    <span className="num text-[13px] text-[#4a5d56]">{a.explanation ?? a.rule_text}</span>
                    {a.explanation && a.model ? <span className="font-mono text-[11px] text-muted">AI explanation · {a.model}</span> : null}
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => { dismiss(a.id); reviewChanged(); }}>Mark expected</Button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="flex flex-col gap-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Chip tone="ai">{Icon.sparkle}AI report</Chip>
            {report?.status === "done" ? (
              report.validated ? <span className="flex items-center gap-1 text-xs font-semibold text-green-deep">{Icon.tick}Fact-checked</span>
                : <span className="text-xs font-semibold text-medium">Template report</span>
            ) : null}
          </div>
          {report === undefined ? <Loading /> : report && report.status === "done" ? (
            <>
              <p className="line-clamp-5 text-base leading-relaxed">{firstParagraph(report.narrative)}</p>
              {report.model ? <span className="font-mono text-[11px] text-muted">{report.model}</span> : null}
              <ButtonLink href={`/reports?months=${stats.month}`} variant="secondary" className="mt-auto">Read the full report</ButtonLink>
            </>
          ) : (
            <>
              <p className="text-sm leading-relaxed text-muted">
                {report?.status === "running" || report?.status === "queued" ? "A report for this month is being written." : `No report for ${monthName(stats.month)} yet.`}
              </p>
              <ButtonLink href={`/reports?months=${stats.month}`} variant="secondary" className="mt-auto">
                {report ? "Open reports" : "Write this month's report"}
              </ButtonLink>
            </>
          )}
        </Card>
      </section>
    </>
  );
}

function flagTitle(a: Anomaly): string {
  const d = a.details as Record<string, string>;
  const label: Record<string, string> = {
    amount_outlier: "Unusually large payment",
    duplicate_charge: "Possible duplicate charge",
    subscription_price_hike: "Subscription price rise",
    new_merchant_large: "Large first payment",
    category_surge: "Category surge",
  };
  return `${label[a.type] ?? a.type} · ${d.merchant ?? d.category ?? ""}`;
}

function firstParagraph(md: string): string {
  return md.split(/\n/).map((l) => l.trim()).find((l) => l && !l.startsWith("#") && !l.startsWith("-")) ?? md;
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Dashboard />
    </Suspense>
  );
}
