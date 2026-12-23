"use client";

import { useState, type FormEvent } from "react";

import { Alert, Button, Card, Chip, Icon, Label, PageHeader, Spinner, inputClass } from "@/components/ui";
import { api } from "@/lib/api";
import { money } from "@/lib/format";
import type { AskResult, SchemaSqlResult } from "@/lib/types";

const EXAMPLES = [
  "How much did I spend last month?",
  "Which 5 merchants did I spend the most at?",
  "Break down my spending by category for each month",
  "How much did I spend on weekends versus weekdays?",
  "What is my average monthly spending on dining?",
];

/** total_spent -> "Total spent" */
function heading(column: string): string {
  const words = column.replace(/[_\s]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function cell(v: string | number | null): string {
  if (v == null) return "–";
  return typeof v === "number" ? money(v, { decimals: !Number.isInteger(v) }) : v;
}

function Result({ r }: { r: AskResult }) {
  const single = r.rows.length === 1 && r.columns.length === 1;
  return (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2.5">
        <h2 className="text-[15px] font-semibold">{r.question}</h2>
        {r.error ? <Chip tone="medium">{Icon.warn}No answer</Chip> : <Chip tone="green">{Icon.tick}Computed by SQLite</Chip>}
      </div>

      {r.error ? (
        <Alert tone="warning">
          The model could not write a working query{r.attempts > 1 ? " in two tries" : ""}: {r.error}. Try rephrasing, for example by naming the month or category.
        </Alert>
      ) : r.rows.length === 0 ? (
        <p className="text-sm text-muted">The query ran but found no matching transactions.</p>
      ) : single ? (
        <div className="flex flex-col gap-1">
          <span className="text-[13px] text-muted">{heading(r.columns[0])}</span>
          <span className="num text-[34px] font-semibold tracking-tight text-primary">{cell(r.rows[0][0])}</span>
        </div>
      ) : (
        <div className="max-h-[32rem] overflow-auto rounded-control border border-line-3">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-subtle text-left text-xs font-semibold text-muted">
              <tr>{r.columns.map((c, i) => <th key={i} scope="col" className="px-3 py-2.5 whitespace-nowrap">{heading(c)}</th>)}</tr>
            </thead>
            <tbody>
              {r.rows.map((row, i) => (
                <tr key={i} className="border-t border-line-3">
                  {row.map((v, j) => (
                    <td key={j} className={`px-3 py-2 ${typeof v === "number" ? "num text-right font-mono" : ""}`}>{cell(v)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {r.truncated ? <p className="text-[13px] text-muted">Showing the first {r.rows.length} rows only.</p> : null}

      {r.sql ? (
        <details className="border-t border-line-3 pt-3">
          <summary className="cursor-pointer text-[13px] font-medium text-green-text">Show the SQL</summary>
          <pre className="mt-2 overflow-auto rounded-control bg-subtle p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap">{r.sql}</pre>
          <p className="mt-2 font-mono text-xs text-muted">{r.model} · {r.attempts === 1 ? "first try" : "after one retry"}</p>
        </details>
      ) : null}
    </Card>
  );
}

const SCHEMA_EXAMPLE = {
  tables: "I have a users table (id, name, email) and an orders table (id, user_id, amount, created_at). orders.user_id points to users.id.",
  question: "Get the second highest order amount for each user.",
};

function TransactionsTab() {
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<AskResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function ask(q: string) {
    if (q.trim().length < 3 || busy) return;
    setQuestion(q);
    setBusy(true);
    setError(null);
    try {
      setResult(await api<AskResult>("/ask", { method: "POST", json: { question: q } }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not ask the question.");
    } finally {
      setBusy(false);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    ask(question);
  }

  return (
    <>
      <Card className="flex flex-col gap-4">
        <p className="text-sm text-muted">The model only writes a SQL query; SQLite runs it on a read-only copy of your transactions, so every number comes from your data.</p>
        <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row">
          <label htmlFor="question" className="sr-only">Question</label>
          <input id="question" className={inputClass} value={question} maxLength={500} autoComplete="off"
            placeholder="e.g. How much did I spend on groceries in October?" onChange={(e) => setQuestion(e.target.value)} />
          <Button type="submit" disabled={busy || question.trim().length < 3} className="shrink-0">
            {busy ? <><Spinner className="size-4" />Thinking…</> : <>{Icon.sparkle}Ask</>}
          </Button>
        </form>
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((q) => (
            <button key={q} type="button" disabled={busy} onClick={() => ask(q)}
              className="rounded-full border border-line-2 bg-surface px-3 py-1.5 text-[13px] text-ink-2 hover:border-primary disabled:opacity-60">
              {q}
            </button>
          ))}
        </div>
      </Card>

      {error ? <Alert>{error}</Alert> : null}
      {busy ? (
        <Card className="flex items-center gap-4">
          <Spinner className="size-7 text-accent" />
          <span className="text-sm text-muted">Writing and running the query. On a local model this can take up to a minute.</span>
        </Card>
      ) : result ? <Result r={result} /> : null}
    </>
  );
}

function CodeBlock({ code, label }: { code: string; label: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    await navigator.clipboard.writeText(code).catch(() => null);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }
  return (
    <div className="relative">
      <pre aria-label={label} className="overflow-auto rounded-control bg-subtle p-4 pr-20 font-mono text-[13px] leading-relaxed whitespace-pre-wrap">{code}</pre>
      <Button type="button" variant="secondary" size="sm" onClick={copy} className="absolute top-2 right-2">{copied ? "Copied" : "Copy"}</Button>
    </div>
  );
}

function SchemaTab() {
  const [tables, setTables] = useState("");
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<SchemaSqlResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const ready = tables.trim().length >= 10 && question.trim().length >= 3;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    setError(null);
    try {
      setResult(await api<SchemaSqlResult>("/ask/sql", { method: "POST", json: { tables, question } }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not write the SQL.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Card className="flex flex-col gap-4">
        <p className="text-sm text-muted">Describe any database in plain words and ask for a query. You get the SQL back; it is checked against the tables as described, never run on real data.</p>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="tables"><Label>Your tables</Label></label>
            <textarea id="tables" rows={4} maxLength={4000} value={tables} onChange={(e) => setTables(e.target.value)}
              placeholder="e.g. I have a users table (id, name, email) and an orders table (id, user_id, amount, created_at)."
              className={`${inputClass} h-auto py-2.5 leading-relaxed`} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="schema-question"><Label>What do you want to get?</Label></label>
            <input id="schema-question" className={inputClass} value={question} maxLength={500} autoComplete="off"
              placeholder="e.g. The second highest order for each user" onChange={(e) => setQuestion(e.target.value)} />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={busy || !ready}>
              {busy ? <><Spinner className="size-4" />Writing…</> : <>{Icon.sparkle}Write SQL</>}
            </Button>
            <Button type="button" variant="secondary" disabled={busy} onClick={() => { setTables(SCHEMA_EXAMPLE.tables); setQuestion(SCHEMA_EXAMPLE.question); }}>
              Try an example
            </Button>
          </div>
        </form>
      </Card>

      {error ? <Alert>{error}</Alert> : null}
      {busy ? (
        <Card className="flex items-center gap-4">
          <Spinner className="size-7 text-accent" />
          <span className="text-sm text-muted">Writing the query and checking it. On a local model this can take up to a minute.</span>
        </Card>
      ) : result ? (
        <Card className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-[15px] font-semibold">{result.question}</h2>
            {result.checked ? <Chip tone="green">{Icon.tick}Runs on the tables as described</Chip> : <Chip tone="medium">{Icon.warn}Not checked</Chip>}
          </div>
          {result.error ? (
            <Alert tone="warning">
              The model could not write a query that runs{result.attempts > 1 ? " in two tries" : ""}: {result.error}. Check the table and column names, or rephrase the question.
              {result.sql ? " Its last attempt is below." : ""}
            </Alert>
          ) : null}
          {result.sql ? <CodeBlock code={result.sql} label="SQL" /> : null}
          <p className="text-[13px] text-muted">Standard SQL, checked on SQLite. Window functions and CTEs also run on PostgreSQL, MySQL 8 and SQL Server; date functions may need adapting.</p>
          {result.tables_sql ? (
            <details className="border-t border-line-3 pt-3">
              <summary className="cursor-pointer text-[13px] font-medium text-green-text">How the model understood your tables</summary>
              <div className="mt-2"><CodeBlock code={result.tables_sql} label="Tables" /></div>
              <p className="mt-2 font-mono text-xs text-muted">{result.model} · {result.attempts === 1 ? "first try" : "after one retry"}</p>
            </details>
          ) : null}
        </Card>
      ) : null}
    </>
  );
}

const TABS = [
  { id: "transactions", label: "My transactions" },
  { id: "schema", label: "Any database" },
] as const;

export default function AskPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("transactions");
  return (
    <>
      <PageHeader title="Ask your data" subtitle="Plain-language questions, answered with SQL." />
      <div role="tablist" aria-label="Ask about" className="flex gap-1 self-start rounded-control border border-line bg-surface p-1">
        {TABS.map((t) => (
          <button key={t.id} id={`tab-${t.id}`} role="tab" type="button" aria-selected={tab === t.id} aria-controls={`panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={`h-9 rounded-[6px] px-4 text-sm font-medium ${tab === t.id ? "bg-primary text-white" : "text-ink-2 hover:bg-subtle"}`}>
            {t.label}
          </button>
        ))}
      </div>
      {/* both stay mounted so switching tabs keeps what was typed and answered */}
      <div id="panel-transactions" role="tabpanel" aria-labelledby="tab-transactions" hidden={tab !== "transactions"} className={`${tab === "transactions" ? "flex" : "hidden"} flex-col gap-6`}>
        <TransactionsTab />
      </div>
      <div id="panel-schema" role="tabpanel" aria-labelledby="tab-schema" hidden={tab !== "schema"} className={`${tab === "schema" ? "flex" : "hidden"} flex-col gap-6`}>
        <SchemaTab />
      </div>
    </>
  );
}
