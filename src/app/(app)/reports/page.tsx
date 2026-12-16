"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";

import { Markdown } from "@/components/Markdown";
import { notificationsChanged } from "@/components/Notifications";
import { Alert, Button, Card, Chip, EmptyState, ButtonLink, Icon, Label, Loading, PageHeader, Spinner } from "@/components/ui";
import { ApiError, api } from "@/lib/api";
import { money, monthName } from "@/lib/format";
import type { Insight, Summary } from "@/lib/types";

const DEFAULT_MONTHS = 2; // the backend reports on the latest 2 months when none are picked

function periodTitle(months: string[]): string {
  if (months.length === 0) return "Choose months";
  if (months.length === 1) return monthName(months[0]);
  return `${monthName(months[0]).split(" ")[0]} to ${monthName(months[months.length - 1])}`;
}

function Reports() {
  const router = useRouter();
  const params = useSearchParams();
  const [all, setAll] = useState<string[] | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [report, setReport] = useState<Insight | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showFacts, setShowFacts] = useState(false);

  useEffect(() => {
    api<Summary>("/stats/summary").then((s) => {
      setAll(s.months);
      const fromUrl = (params.get("months") ?? "").split(",").filter((m) => s.months.includes(m));
      setPicked(fromUrl.length ? fromUrl : s.months.slice(-DEFAULT_MONTHS));
    }).catch((e) => setError(e.message));
  }, [params]);

  const key = [...picked].sort().join(",");

  const fetchReport = useCallback(async (k: string) => {
    try {
      return await api<Insight>(`/insights/${k}`);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) return null;
      throw e;
    }
  }, []);

  // load the saved report whenever the selection changes
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  useEffect(() => {
    if (!key) return;
    let stop = false;
    fetchReport(key)
      .then((r) => { if (!stop) { setReport(r); setLoadedKey(key); } })
      .catch((e) => { if (!stop) setError(e instanceof Error ? e.message : "Could not load the report."); });
    return () => { stop = true; };
  }, [key, fetchReport]);
  const loadingReport = key !== "" && loadedKey !== key;

  // while a report is being written, check again every 3 seconds
  useEffect(() => {
    if (!report || (report.status !== "running" && report.status !== "queued")) return;
    const timer = setTimeout(async () => {
      const next = await fetchReport(report.month).catch(() => report);
      setReport(next);
      if (next && next.status !== "running" && next.status !== "queued") notificationsChanged();
    }, 3000);
    return () => clearTimeout(timer);
  }, [report, fetchReport]);

  function toggle(m: string) {
    const next = picked.includes(m) ? picked.filter((x) => x !== m) : [...picked, m].sort();
    setPicked(next);
    setShowFacts(false);
    router.replace(next.length ? `/reports?months=${next.join(",")}` : "/reports");
  }

  async function generate() {
    setError(null);
    try {
      const q = picked.map((m) => `months=${m}`).join("&");
      setReport(await api<Insight>(`/insights?${q}`, { method: "POST" })); // status "running": polling starts
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start the report.");
    }
  }

  if (error) return <Alert>{error}</Alert>;
  if (!all) return <Loading />;
  if (all.length === 0) {
    return (
      <>
        <PageHeader title="AI reports" />
        <EmptyState title="Nothing to report on yet"><p className="text-sm text-muted">Import a statement first.</p><ButtonLink href="/import">Import CSV</ButtonLink></EmptyState>
      </>
    );
  }

  const busy = report?.status === "running" || report?.status === "queued";
  const facts = report?.facts as Record<string, unknown> | undefined;
  const factRows: [string, string][] = facts && Object.keys(facts).length ? [
    ["Income", money(facts.income as number)],
    ["Spending", money(facts.spending as number)],
    ["Net", money(facts.net as number)],
    ["Savings rate", facts.savings_rate_pct != null ? `${facts.savings_rate_pct}%` : "–"],
    ["Largest category", String(facts.largest_category ?? "–")],
    ["Top merchant", String(facts.top_merchant ?? "–")],
    ["Anomalies", String((facts.anomalies as unknown[] | undefined)?.length ?? 0)],
  ] : [];

  return (
    <>
      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-2">
            <Chip tone="ai" className="self-start">{Icon.sparkle}AI report</Chip>
            <h1 className="text-[28px] font-semibold tracking-tight text-primary">{periodTitle([...picked].sort())}</h1>
          </div>
          <Button onClick={generate} disabled={busy || picked.length === 0}>
            {busy ? <><Spinner className="size-4" />Writing…</> : <>{Icon.sparkle}{report ? "Regenerate report" : "Generate report"}</>}
          </Button>
        </div>
        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="sr-only">Months in the report</legend>
          <Label>Months</Label>
          {all.map((m) => {
            const on = picked.includes(m);
            return (
              <button key={m} type="button" aria-pressed={on} onClick={() => toggle(m)}
                className={`h-10 rounded-control border px-3.5 text-[13px] font-medium ${on ? "border-primary bg-primary text-white" : "border-line-2 bg-surface text-ink-2 hover:border-primary"}`}>
                {on ? "✓ " : ""}{monthName(m, true)}
              </button>
            );
          })}
          <span className="ml-1 text-[13px] text-muted">Pick one month or several; the report covers them together.</span>
        </fieldset>
      </header>

      {loadingReport ? <Loading label="Looking for a saved report…" /> : !report ? (
        <EmptyState title={`No report for ${periodTitle([...picked].sort())} yet`}>
          <p className="max-w-prose text-sm text-muted">The model writes the text; every number in it comes from your data and is checked before you see it. On a local model this takes a minute or more per month.</p>
          <Button onClick={generate} disabled={picked.length === 0}>{Icon.sparkle}Generate report</Button>
        </EmptyState>
      ) : busy ? (
        <Card className="flex items-center gap-4">
          <Spinner className="size-9 text-accent" />
          <div className="flex flex-col gap-1">
            <span className="text-[15px] font-semibold">Writing the report…</span>
            <span className="text-[13px] text-muted">Several months can take a few minutes on a local model. You can leave this page: the report keeps going, and the bell lets you know when it is ready.</span>
          </div>
        </Card>
      ) : report.status === "failed" ? (
        <Alert>The report failed: {report.error ?? "unknown error"}. Try again; if it keeps failing, check that Ollama is running.</Alert>
      ) : (
        <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <Card className="flex flex-col gap-5 p-8 xl:col-span-2">
            <div className="flex flex-wrap items-center gap-2.5">
              {report.validated ? <Chip tone="green">{Icon.tick}Fact check passed</Chip> : <Chip tone="medium">{Icon.warn}Template report</Chip>}
              <span className="font-mono text-xs text-muted">{report.model ?? "template"} · {new Date(report.created_at).toLocaleString()}</span>
            </div>
            {!report.validated ? (
              <Alert tone="warning">
                Both AI drafts failed the fact check, so this is a plain summary built only from your numbers.
                {report.rejected_for ? <span className="mt-1 block font-mono text-xs">Rejected for: {report.rejected_for}</span> : null}
              </Alert>
            ) : null}
            <div className="max-w-[68ch] text-[17px] leading-[1.7] text-ink"><Markdown text={report.narrative} /></div>
            <div className="flex flex-wrap gap-2.5 border-t border-line-3 pt-4">
              <Button variant="secondary" size="sm" onClick={() => setShowFacts(!showFacts)}>{showFacts ? "Hide" : "Show"} the facts JSON</Button>
            </div>
            {showFacts ? <pre className="max-h-96 overflow-auto rounded-control bg-subtle p-4 font-mono text-xs leading-relaxed">{JSON.stringify(report.facts, null, 2)}</pre> : null}
          </Card>
          <Card className="flex flex-col gap-4">
            <h2 className="text-[15px] font-semibold">Numbers the model was given</h2>
            <p className="text-[13px] leading-normal text-muted">Computed by Python{facts?.currency ? ` in ${facts.currency}` : ""}. A draft that uses any other number is rejected.</p>
            <dl className="num flex flex-col text-sm">
              {factRows.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3 border-t border-line-3 py-2.5"><dt className="text-muted">{k}</dt><dd className="text-right font-mono">{v}</dd></div>
              ))}
            </dl>
          </Card>
        </section>
      )}
    </>
  );
}

export default function ReportsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Reports />
    </Suspense>
  );
}
