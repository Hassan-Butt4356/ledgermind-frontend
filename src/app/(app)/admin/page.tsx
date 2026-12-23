"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";

import { DailyCalls } from "@/components/charts";
import { Alert, Card, Chip, EmptyState, Loading, PageHeader } from "@/components/ui";
import { ApiError, api } from "@/lib/api";
import { money } from "@/lib/format";
import type { CallStats, LlmOverview } from "@/lib/types";

const RANGES = [7, 30, 90];
const PURPOSE: Record<string, string> = {
  categorize: "Categorize transactions",
  explain: "Explain flagged payments",
  report: "Write reports",
  sql: "Ask your data (text-to-SQL)",
  sql_schema: "SQL for any database",
  embed: "Embeddings (similar merchants)",
  other: "Other",
};
const SOURCE: Record<string, string> = { rule: "Rule or cache", rag: "Similar merchants", llm: "LLM", user: "You (corrections)", none: "Not categorized" };

const seconds = (ms: number | null) => (ms == null ? "–" : ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`);
const pct = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : "–");

export default function AdminPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Usage />
    </Suspense>
  );
}

function Usage() {
  const router = useRouter();
  const params = useSearchParams();
  const days = Number(params.get("days")) || 30;
  const [data, setData] = useState<{ days: number; overview: LlmOverview } | null>(null);
  const [error, setError] = useState<{ days: number; status: number; message: string } | null>(null);

  useEffect(() => {
    let stop = false;
    api<LlmOverview>(`/admin/llm?days=${days}`)
      .then((overview) => { if (!stop) setData({ days, overview }); })
      .catch((e) => { if (!stop) setError({ days, status: e instanceof ApiError ? e.status : 0, message: e.message }); });
    return () => { stop = true; };
  }, [days]);

  const header = (
    <PageHeader
      title="LLM usage"
      subtitle="Every model call across all accounts. Prompts and answers are not stored, only how each call went."
      actions={
        <div className="flex rounded-control bg-subtle p-1" role="group" aria-label="Period">
          {RANGES.map((d) => (
            <button key={d} type="button" aria-pressed={days === d} onClick={() => router.replace(`/admin?days=${d}`)}
              className={`h-9 rounded-[8px] px-3.5 text-sm font-medium ${days === d ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"}`}>
              {d} days
            </button>
          ))}
        </div>
      }
    />
  );

  if (error?.days === days) {
    return (
      <>
        {header}
        {error.status === 403 ? (
          <EmptyState title="Admins only">This page is for the accounts listed in the server&apos;s ADMIN_EMAILS setting.</EmptyState>
        ) : <Alert>{error.message}</Alert>}
      </>
    );
  }
  const o = data?.days === days ? data.overview : null;
  if (!o) return <>{header}<Loading /></>;

  const t = o.totals;
  const failed = t.invalid + t.errors;
  const cat = o.categorization;
  const rep = o.reports;
  return (
    <>
      {header}
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
        <span>Provider <span className="font-medium text-ink">{o.provider}</span></span>
        {Object.entries(o.models).map(([role, model]) => (
          <Chip key={role} tone="ai"><span className="text-muted">{role}</span> <span className="font-mono">{model}</span></Chip>
        ))}
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Calls" value={money(t.calls)} note={`${pct(t.ok, t.calls)} answered · ${money(o.user_count)} accounts`} />
        <Kpi label="Failed" value={money(failed)} tone={failed ? "bad" : undefined}
          note={`${money(t.invalid)} unusable answers · ${money(t.errors)} errors`} />
        <Kpi label="Average latency" value={seconds(t.avg_ms)} note={`95% of calls within ${seconds(t.p95_ms)}`} />
        <Kpi label="Tokens generated" value={money(t.output_tokens)}
          note={`${t.tokens_per_s == null ? "–" : `${t.tokens_per_s} tokens/s`} · ${money(t.prompt_tokens)} prompt tokens`} />
      </section>

      <Card>
        {t.calls ? <DailyCalls days={o.daily} /> : (
          <p className="text-sm text-muted">No model calls in the last {o.days} days. Calls are recorded from this version on.</p>
        )}
      </Card>

      <section className="grid grid-cols-1 gap-4">
        <StatsTable title="By task" rows={o.by_purpose} name={(k) => PURPOSE[k] ?? k} />
        <StatsTable title="By model" rows={o.by_model} name={(k) => <span className="font-mono text-[13px]">{k}</span>} />
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-[17px] font-semibold">How transactions were categorized</h2>
            <span className="num text-sm text-muted">{money(cat.total)} rows</span>
          </div>
          <Bars rows={Object.entries(cat.by_source).sort((a, b) => b[1] - a[1]).map(([k, v]) => [SOURCE[k] ?? k, v])} total={cat.total} />
          <dl className="grid grid-cols-2 gap-3 border-t border-line-3 pt-4 text-sm">
            <Fact label="Sent to review" value={`${money(cat.needs_review)} (${pct(cat.needs_review, cat.total)})`} />
            <Fact label="Average LLM confidence" value={cat.llm_avg_confidence == null ? "–" : cat.llm_avg_confidence.toFixed(2)} />
          </dl>
        </Card>
        <Card className="flex flex-col gap-4">
          <h2 className="text-[17px] font-semibold">Reports: fact check</h2>
          <Bars rows={[["Passed the number check", rep.validated], ["Template fallback", rep.template], ["Job failed", rep.failed]]}
            total={rep.done + rep.failed} />
          <dl className="grid grid-cols-2 gap-3 border-t border-line-3 pt-4 text-sm">
            <Fact label="Flag explanations by the LLM" value={money(rep.explanations_ai)} />
            <Fact label="Flag explanations from the template" value={money(rep.explanations_template)} />
          </dl>
        </Card>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card className="flex flex-col gap-3">
          <h2 className="text-[17px] font-semibold">Recent failures</h2>
          {o.recent_failures.length ? (
            <ul className="flex flex-col">
              {o.recent_failures.map((f, i) => (
                <li key={i} className="flex flex-col gap-1 border-t border-line-3 py-3">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <Chip tone={f.status === "error" ? "high" : "medium"}>{f.status === "error" ? "Error" : "Unusable answer"}</Chip>
                    <span className="font-medium">{PURPOSE[f.purpose] ?? f.purpose}</span>
                    <span className="num text-xs text-muted">{new Date(f.created_at).toLocaleString("en-GB")} · {seconds(f.latency_ms)}</span>
                  </div>
                  <span className="font-mono text-[12px] break-words text-ink-2">{f.model} · {f.error ?? "no details"}</span>
                </li>
              ))}
            </ul>
          ) : <p className="border-t border-line-3 pt-3 text-sm text-muted">No failed calls in this period.</p>}
        </Card>
        <Card className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-[17px] font-semibold">Most active accounts</h2>
            <span className="num text-sm text-muted">{money(o.user_count)} in total</span>
          </div>
          {o.users.length ? (
            <div className="overflow-x-auto">
              <table className="num w-full text-sm">
                <thead>
                  <tr className="text-left text-xs tracking-wide text-muted uppercase">
                    <th className="py-2 font-semibold">Account</th>
                    <th className="py-2 pl-4 text-right font-semibold whitespace-nowrap">Transactions</th>
                    <th className="py-2 pl-4 text-right font-semibold whitespace-nowrap">By LLM</th>
                    <th className="py-2 pl-4 text-right font-semibold whitespace-nowrap">Reports</th>
                  </tr>
                </thead>
                <tbody>
                  {o.users.map((u) => (
                    <tr key={u.email} className="border-t border-line-3">
                      <td className="max-w-56 truncate py-2.5" title={u.email}>{u.email}</td>
                      <td className="py-2.5 pl-4 text-right whitespace-nowrap">{money(u.transactions)}</td>
                      <td className="py-2.5 pl-4 text-right whitespace-nowrap">{money(u.llm_rows)}</td>
                      <td className="py-2.5 pl-4 text-right whitespace-nowrap">{money(u.reports)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="border-t border-line-3 pt-3 text-sm text-muted">No activity in this period.</p>}
        </Card>
      </section>
    </>
  );
}

function Kpi({ label, value, note, tone }: { label: string; value: string; note: string; tone?: "bad" }) {
  return (
    <Card className="flex flex-col gap-2">
      <span className="text-xs font-semibold tracking-[0.08em] text-muted uppercase">{label}</span>
      <span className={`num text-[28px] font-semibold tracking-tight ${tone === "bad" ? "text-[#9F1D12]" : "text-primary"}`}>{value}</span>
      <span className="text-[13px] text-muted">{note}</span>
    </Card>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-muted">{label}</dt>
      <dd className="num font-semibold">{value}</dd>
    </div>
  );
}

function Bars({ rows, total }: { rows: [string, number][]; total: number }) {
  if (!total) return <p className="text-sm text-muted">Nothing in this period.</p>;
  return (
    <ul className="flex flex-col gap-2.5">
      {rows.map(([name, n]) => (
        <li key={name} className="grid grid-cols-[minmax(0,12rem)_1fr_auto] items-center gap-3 text-sm">
          <span className="truncate" title={name}>{name}</span>
          <span className="h-2.5 rounded bg-line-3">
            <span className="block h-full rounded bg-primary" style={{ width: `${(n / total) * 100}%` }} />
          </span>
          <span className="num w-24 text-right">{money(n)} <span className="text-muted">({pct(n, total)})</span></span>
        </li>
      ))}
    </ul>
  );
}

function StatsTable({ title, rows, name }: { title: string; rows: CallStats[]; name: (key: string) => ReactNode }) {
  return (
    <Card className="flex flex-col gap-3">
      <h2 className="text-[17px] font-semibold">{title}</h2>
      {rows.length ? (
        <div className="overflow-x-auto">
          <table className="num w-full text-sm">
            <thead>
              <tr className="text-left text-xs tracking-wide text-muted uppercase">
                <th className="py-2 font-semibold"><span className="sr-only">Name</span></th>
                <th className="py-2 pl-4 text-right font-semibold whitespace-nowrap">Calls</th>
                <th className="py-2 pl-4 text-right font-semibold whitespace-nowrap">Failed</th>
                <th className="py-2 pl-4 text-right font-semibold whitespace-nowrap">Avg</th>
                <th className="py-2 pl-4 text-right font-semibold whitespace-nowrap">p95</th>
                <th className="py-2 pl-4 text-right font-semibold whitespace-nowrap">Tokens out</th>
                <th className="py-2 pl-4 text-right font-semibold whitespace-nowrap">Tokens/s</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key} className="border-t border-line-3">
                  <td className="min-w-44 py-2.5 pr-3 [overflow-wrap:anywhere]">{name(r.key)}{r.key === "embed" ? <span className="block text-xs text-muted">{money(r.items)} texts</span> : null}</td>
                  <td className="py-2.5 pl-4 text-right whitespace-nowrap">{money(r.calls)}</td>
                  <td className={`py-2.5 pl-4 text-right whitespace-nowrap ${r.invalid + r.errors ? "font-semibold text-[#9F1D12]" : ""}`}>{money(r.invalid + r.errors)}</td>
                  <td className="py-2.5 pl-4 text-right whitespace-nowrap">{seconds(r.avg_ms)}</td>
                  <td className="py-2.5 pl-4 text-right whitespace-nowrap">{seconds(r.p95_ms)}</td>
                  <td className="py-2.5 pl-4 text-right whitespace-nowrap">{money(r.output_tokens)}</td>
                  <td className="py-2.5 pl-4 text-right whitespace-nowrap">{r.tokens_per_s ?? "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="text-sm text-muted">No calls in this period.</p>}
    </Card>
  );
}
