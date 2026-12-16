"use client";

import { useState } from "react";

import { money, monthName } from "@/lib/format";

/** Round a maximum up to a "nice" axis top (1, 2, 2.5, 5 x 10^n) and return two gridline values. */
export function niceTicks(max: number): number[] {
  if (max <= 0) return [0];
  const exp = 10 ** Math.floor(Math.log10(max));
  const top = [1, 2, 2.5, 5, 10].map((m) => m * exp).find((v) => v >= max) ?? 10 * exp;
  return [top / 2, top];
}

/** Horizontal bars, largest first; highlighted categories use the accent. */
export function CategoryBars({ rows, highlight, currency }: {
  rows: { category: string; total: number }[];
  highlight: Set<string>;
  currency: string;
}) {
  const [asTable, setAsTable] = useState(false);
  const max = Math.max(...rows.map((r) => r.total), 1);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[17px] font-semibold">Spending by category</h2>
        <button className="text-[13px] font-medium text-green-text hover:underline" onClick={() => setAsTable(!asTable)}>
          {asTable ? "Chart view" : "Table view"}
        </button>
      </div>
      {asTable ? (
        <table className="num w-full text-sm">
          <thead><tr className="text-left text-xs tracking-wide text-muted uppercase"><th className="py-2 font-semibold">Category</th><th className="py-2 text-right font-semibold">{currency}</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.category} className="border-t border-line-3"><td className="py-2">{r.category}</td><td className="py-2 text-right">{money(r.total)}</td></tr>)}</tbody>
        </table>
      ) : (
        <ul className="num flex flex-col gap-3 text-[13px]">
          {rows.map((r) => (
            <li key={r.category} className="grid grid-cols-[110px_1fr_92px] items-center gap-3" title={`${r.category}: ${currency} ${money(r.total)}`}>
              <span className={`truncate ${r.category === "Other" || r.category === "Uncategorized" ? "text-muted" : ""}`}>{r.category}</span>
              <span className="h-3 rounded-r bg-line-3">
                <span
                  className={`block h-full rounded-r ${highlight.has(r.category) ? "bg-accent" : r.category === "Other" || r.category === "Uncategorized" ? "bg-[#8fa89f]" : "bg-primary"}`}
                  style={{ width: `${Math.max((r.total / max) * 100, 1)}%` }}
                />
              </span>
              <span className="text-right">{money(r.total)}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-muted">
        {currency}. {highlight.size ? "Green marks a category flagged as a surge this month." : "Largest first."}
      </p>
    </div>
  );
}

/** Paired columns per month (spending, income) on one axis, with a hover tooltip. */
export function TrendChart({ trend, current, currency }: {
  trend: { month: string; spending: number; income: number }[];
  current: string | null;
  currency: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const ticks = niceTicks(Math.max(...trend.flatMap((t) => [t.spending, t.income]), 0));
  const top = ticks[ticks.length - 1] || 1;
  const H = 220;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[17px] font-semibold">Income and spending by month</h2>
        <div className="flex gap-4 text-xs text-ink-2">
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-primary" />Spending</span>
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-[#9ed9be]" />Income</span>
        </div>
      </div>
      <div className="relative ml-16" style={{ height: H }} onMouseLeave={() => setHover(null)}>
        {ticks.map((t) => (
          <div key={t} className="pointer-events-none absolute inset-x-0 border-t border-dashed border-line-3" style={{ bottom: (t / top) * H }}>
            <span className="num absolute right-full mr-2 -translate-y-1/2 whitespace-nowrap text-[11px] text-muted">{money(t)}</span>
          </div>
        ))}
        <div className="absolute inset-0 grid items-end gap-2.5 border-b border-line-2" style={{ gridTemplateColumns: `repeat(${trend.length}, minmax(0, 1fr))` }}>
          {trend.map((t, i) => (
            <button
              key={t.month}
              type="button"
              aria-label={`${monthName(t.month)}: spending ${currency} ${money(t.spending)}, income ${currency} ${money(t.income)}`}
              className="relative flex h-full items-end justify-center gap-0.5 rounded-t focus-visible:bg-subtle"
              onMouseEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
            >
              <span className="w-[38%] max-w-7 rounded-t bg-primary" style={{ height: (t.spending / top) * H }} />
              <span className="w-[38%] max-w-7 rounded-t bg-[#9ed9be]" style={{ height: (t.income / top) * H }} />
            </button>
          ))}
        </div>
        {hover != null ? (
          <div
            className="num pointer-events-none absolute top-2 z-10 w-44 -translate-x-1/2 rounded-control border border-line bg-surface p-3 text-xs shadow-lg"
            style={{ left: `${((hover + 0.5) / trend.length) * 100}%` }}
          >
            <div className="mb-1.5 font-semibold">{monthName(trend[hover].month)}</div>
            <div className="flex justify-between"><span className="text-muted">Spending</span>{money(trend[hover].spending)}</div>
            <div className="flex justify-between"><span className="text-muted">Income</span>{money(trend[hover].income)}</div>
          </div>
        ) : null}
      </div>
      <div className="num ml-16 grid gap-2.5 text-center text-xs text-muted" style={{ gridTemplateColumns: `repeat(${trend.length}, minmax(0, 1fr))` }}>
        {trend.map((t) => (
          <span key={t.month} className={t.month === current ? "font-semibold text-ink" : ""}>{monthName(t.month, true).slice(0, 3)}</span>
        ))}
      </div>
    </div>
  );
}

/** Calls per day as stacked columns: answered (light green) under failed (dark red), with a tooltip. */
export function DailyCalls({ days }: { days: { date: string; calls: number; failed: number; output_tokens: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const H = 180;
  const ticks = niceTicks(Math.max(...days.map((d) => d.calls), 0)).filter(Number.isInteger); // counts: no 2.5
  const top = ticks[ticks.length - 1] || 1;
  const label = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  const every = Math.ceil(days.length / 8); // at most ~8 date labels under the axis
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[17px] font-semibold">Calls per day</h2>
        <div className="flex gap-4 text-xs text-ink-2">
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-[#9ed9be]" />Answered</span>
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-[#9F1D12]" />Failed</span>
        </div>
      </div>
      <div className="relative ml-12" style={{ height: H }} onMouseLeave={() => setHover(null)}>
        {ticks.map((t) => (
          <div key={t} className="pointer-events-none absolute inset-x-0 border-t border-dashed border-line-3" style={{ bottom: (t / top) * H }}>
            <span className="num absolute right-full mr-2 -translate-y-1/2 whitespace-nowrap text-[11px] text-muted">{money(t)}</span>
          </div>
        ))}
        <div className="absolute inset-0 grid items-end gap-[2px] border-b border-line-2" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}>
          {days.map((d, i) => (
            <button
              key={d.date}
              type="button"
              aria-label={`${label(d.date)}: ${d.calls} calls, ${d.failed} failed`}
              className="flex h-full flex-col items-center justify-end gap-[2px] focus-visible:bg-subtle"
              onMouseEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
            >
              {d.failed ? <span className="w-full max-w-6 rounded-t bg-[#9F1D12]" style={{ height: (d.failed / top) * H }} /> : null}
              {d.calls - d.failed ? (
                <span className={`w-full max-w-6 bg-[#9ed9be] ${d.failed ? "" : "rounded-t"}`} style={{ height: ((d.calls - d.failed) / top) * H }} />
              ) : null}
            </button>
          ))}
        </div>
        {hover != null ? (
          <div
            className="num pointer-events-none absolute top-2 z-10 w-44 -translate-x-1/2 rounded-control border border-line bg-surface p-3 text-xs shadow-lg"
            style={{ left: `${Math.min(Math.max(((hover + 0.5) / days.length) * 100, 15), 85)}%` }}
          >
            <div className="mb-1.5 font-semibold">{label(days[hover].date)}</div>
            <div className="flex justify-between"><span className="text-muted">Calls</span>{money(days[hover].calls)}</div>
            <div className="flex justify-between"><span className="text-muted">Failed</span>{money(days[hover].failed)}</div>
            <div className="flex justify-between"><span className="text-muted">Output tokens</span>{money(days[hover].output_tokens)}</div>
          </div>
        ) : null}
      </div>
      <div className="num ml-12 grid gap-[2px] text-center text-[11px] text-muted" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}>
        {days.map((d, i) => (
          <span key={d.date} className="overflow-visible whitespace-nowrap">{(days.length - 1 - i) % every === 0 ? label(d.date) : ""}</span>
        ))}
      </div>
    </div>
  );
}
