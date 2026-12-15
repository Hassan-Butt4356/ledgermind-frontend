"use client";

import { CategorySelect } from "@/components/CategorySelect";
import { money, shortDate, sourceLabel } from "@/lib/format";
import type { Category, Transaction } from "@/lib/types";

export function TransactionTable({ rows, categories, onSaved }: {
  rows: Transaction[];
  categories: Category[];
  onSaved: (t: Transaction) => void;
}) {
  return (
    <div className="overflow-x-auto rounded-card border border-line bg-surface">
      <table className="w-full min-w-[760px] border-separate border-spacing-0 text-sm">
        <thead>
          <tr className="bg-subtle text-left text-xs tracking-[0.06em] text-muted uppercase">
            <th scope="col" className="w-[10%] border-b border-line-3 px-4 py-3 font-semibold">Date</th>
            <th scope="col" className="w-[38%] border-b border-line-3 px-4 py-3 font-semibold">Merchant</th>
            <th scope="col" className="w-[22%] border-b border-line-3 px-4 py-3 font-semibold">Category</th>
            <th scope="col" className="w-[12%] border-b border-line-3 px-4 py-3 font-semibold">Decided by</th>
            <th scope="col" className="w-[18%] border-b border-line-3 px-4 py-3 text-right font-semibold">Amount</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => (
            <tr key={t.id} className="[&:last-child>*]:border-b-0">
              <td className="num border-b border-line-3 px-4 py-3 text-[#4a5d56]">{shortDate(t.date)}</td>
              <th scope="row" className="border-b border-line-3 px-4 py-3 text-left font-medium">
                <div className="flex flex-col gap-0.5">
                  <span>{t.merchant_clean}</span>
                  <span className="truncate font-mono text-[11px] font-normal text-muted" title={t.raw_description}>{t.raw_description}</span>
                </div>
              </th>
              <td className="border-b border-line-3 px-4 py-3"><CategorySelect txn={t} categories={categories} onSaved={onSaved} /></td>
              <td className="border-b border-line-3 px-4 py-3 font-mono text-xs text-[#4a5d56]" title={t.model ?? undefined}>{sourceLabel(t.source, t.confidence)}</td>
              <td className={`num border-b border-line-3 px-4 py-3 text-right font-semibold ${t.amount > 0 ? "text-green-text" : ""}`}>
                {t.amount > 0 ? "+" : "−"}{money(Math.abs(t.amount), { decimals: true })} <span className="text-xs font-normal text-muted">{t.currency}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SourceLegend() {
  return (
    <span className="text-[13px] text-muted">
      <span className="font-mono text-xs">rule</span> regex rule · <span className="font-mono text-xs">similar</span> matched past examples ·{" "}
      <span className="font-mono text-xs">ai 0.91</span> model with its confidence · <span className="font-mono text-xs">you</span> your correction
    </span>
  );
}
