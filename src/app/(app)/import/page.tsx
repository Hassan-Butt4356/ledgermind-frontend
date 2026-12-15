"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState, type FormEvent } from "react";

import { JobProgress } from "@/components/JobProgress";
import { Alert, Button, Card, Chip, Field, Label, Loading, PageHeader, inputClass } from "@/components/ui";
import { api } from "@/lib/api";
import type { ColumnMapping, ImportJob, ImportPreview } from "@/lib/types";

type AmountMode = "amount" | "split";

function ImportFlow() {
  const welcome = useSearchParams().get("welcome");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping | null>(null);
  const [mode, setMode] = useState<AmountMode>("amount");
  const [dateOrder, setDateOrder] = useState<"auto" | "day" | "month">("auto");
  const [jobId, setJobId] = useState<number | null>(null);
  const [jobs, setJobs] = useState<ImportJob[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadJobs = useCallback(() => {
    api<ImportJob[]>("/imports").then((j) => setJobs(j.filter((x) => x.filename !== "recategorize").slice(0, 8))).catch(() => null);
  }, []);
  useEffect(loadJobs, [loadJobs]);

  async function choose(f: File | null) {
    setFile(f);
    setPreview(null);
    setJobId(null);
    setError(null);
    if (!f) return;
    setBusy(true);
    try {
      const body = new FormData();
      body.append("file", f);
      const p = await api<ImportPreview>("/imports/preview", { method: "POST", body });
      const guess: ColumnMapping = p.mapping ?? { date: "", description: "", amount: "" };
      setPreview(p);
      setMapping(guess);
      setMode(guess.debit || guess.credit ? "split" : "amount");
      setDateOrder(guess.dayfirst === true ? "day" : guess.dayfirst === false ? "month" : "auto");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read this file.");
    } finally {
      setBusy(false);
    }
  }

  async function start(e: FormEvent) {
    e.preventDefault();
    if (!file || !mapping) return;
    const m: ColumnMapping = {
      date: mapping.date,
      description: mapping.description,
      amount: mode === "amount" ? mapping.amount || null : null,
      debit: mode === "split" ? mapping.debit || null : null,
      credit: mode === "split" ? mapping.credit || null : null,
      currency: mapping.currency || null,
      date_format: mapping.date_format || null,
      dayfirst: dateOrder === "auto" ? null : dateOrder === "day",
      negate_amount: !!mapping.negate_amount,
    };
    setBusy(true);
    setError(null);
    try {
      const body = new FormData();
      body.append("file", file);
      body.append("mapping", JSON.stringify(m));
      const { job_id } = await api<{ job_id: number }>("/imports", { method: "POST", body });
      setJobId(job_id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start the import.");
    } finally {
      setBusy(false);
    }
  }

  const col = (key: keyof ColumnMapping, label: string, optional = false) => (
    <Field label={label}>
      <select className={inputClass} required={!optional} value={(mapping?.[key] as string) ?? ""}
        onChange={(e) => setMapping({ ...mapping!, [key]: e.target.value })}>
        <option value="">{optional ? "None" : "Choose a column…"}</option>
        {preview?.columns.map((c) => <option key={c}>{c}</option>)}
      </select>
    </Field>
  );

  return (
    <>
      <PageHeader title="Import a statement" subtitle="CSV exported from your bank. Rows you already imported are skipped." />
      {welcome ? <Alert tone="success">Your account is ready. Import a CSV to get started; the sample files in the backend&apos;s data folder work too.</Alert> : null}

      <Card className="flex flex-col gap-5">
        <label className="flex cursor-pointer flex-col items-center gap-2 rounded-card border-2 border-dashed border-line-2 bg-subtle px-6 py-10 text-center hover:border-accent">
          <span className="text-primary">{/* upload icon */}
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 15V4M7 9l5-5 5 5M5 20h14" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
          <span className="text-base font-semibold text-primary">{file ? file.name : "Choose a CSV file"}</span>
          <span className="text-[13px] text-muted">Up to 10 MB. We detect the columns and show you the first rows before anything is saved.</span>
          <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => choose(e.target.files?.[0] ?? null)} />
        </label>
        {busy && !preview ? <Loading label="Reading the file…" /> : null}
        {error ? <Alert>{error}</Alert> : null}
      </Card>

      {preview && mapping && jobId == null ? (
        <Card className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[17px] font-semibold">Check the columns</h2>
            {preview.mapping ? <Chip tone="green">Detected automatically</Chip> : <Chip tone="review">Please choose the columns</Chip>}
          </div>
          <form onSubmit={start} className="flex flex-col gap-5">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {col("date", "Date")}
              {col("description", "Description")}
              {col("currency", "Currency", true)}
            </div>
            <div className="flex flex-col gap-3">
              <Label>Amounts</Label>
              <div role="radiogroup" className="flex flex-wrap gap-2">
                {([["amount", "One signed amount column"], ["split", "Separate debit and credit columns"]] as const).map(([v, label]) => (
                  <label key={v} className={`flex h-10 cursor-pointer items-center gap-2 rounded-control border px-3.5 text-[13px] ${mode === v ? "border-primary bg-accent-soft font-semibold text-primary" : "border-line-2 text-ink-2"}`}>
                    <input type="radio" name="mode" className="sr-only" checked={mode === v} onChange={() => setMode(v)} />{label}
                  </label>
                ))}
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {mode === "amount" ? col("amount", "Amount") : <>{col("debit", "Debit (money out)", true)}{col("credit", "Credit (money in)", true)}</>}
                <Field label="Date order">
                  <select className={inputClass} value={dateOrder} onChange={(e) => setDateOrder(e.target.value as typeof dateOrder)}>
                    <option value="auto">Detect from the data</option>
                    <option value="day">Day first (05/11/2026)</option>
                    <option value="month">Month first (11/05/2026)</option>
                  </select>
                </Field>
              </div>
              {mode === "amount" ? (
                <label className="flex items-center gap-2.5 text-[13px] text-ink-2">
                  <input type="checkbox" className="size-4 accent-primary" checked={!!mapping.negate_amount} onChange={(e) => setMapping({ ...mapping, negate_amount: e.target.checked })} />
                  My bank shows spending as positive numbers
                </label>
              ) : null}
            </div>

            <div className="overflow-x-auto rounded-control border border-line">
              <table className="num w-full text-left text-[13px]">
                <caption className="bg-subtle px-3 py-2 text-left text-xs font-semibold text-muted">First {preview.sample.length} rows of {file?.name}</caption>
                <thead><tr>{preview.columns.map((c) => <th key={c} scope="col" className="border-b border-line-3 bg-subtle px-3 py-2 font-semibold whitespace-nowrap">{c}</th>)}</tr></thead>
                <tbody>{preview.sample.map((r, i) => <tr key={i}>{preview.columns.map((c) => <td key={c} className="border-b border-line-3 px-3 py-2 whitespace-nowrap">{r[c]}</td>)}</tr>)}</tbody>
              </table>
            </div>
            <div className="flex justify-end"><Button type="submit" disabled={busy}>{busy ? "Starting…" : "Import and categorize"}</Button></div>
          </form>
        </Card>
      ) : null}

      {jobId != null ? <Card><JobProgress jobId={jobId} onDone={loadJobs} /></Card> : null}

      <Card className="flex flex-col gap-3">
        <h2 className="text-[17px] font-semibold">Recent imports</h2>
        {jobs == null ? <Loading /> : jobs.length === 0 ? <p className="text-sm text-muted">Nothing imported yet.</p> : (
          <ul className="num text-sm">
            {jobs.map((j) => (
              <li key={j.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-line-3 py-3">
                <span className="font-medium">{j.filename}</span>
                <span className="text-[13px] text-muted">{j.inserted} new · {j.duplicates} skipped</span>
                {j.status === "done" ? <Chip tone="green">Done</Chip> : j.status === "failed" ? <Chip tone="high" className="max-w-full truncate" >{j.error ?? "Failed"}</Chip> : <Chip tone="neutral">{Math.round(j.progress * 100)}%</Chip>}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}

export default function ImportPage() {
  return (
    <Suspense fallback={<Loading />}>
      <ImportFlow />
    </Suspense>
  );
}
