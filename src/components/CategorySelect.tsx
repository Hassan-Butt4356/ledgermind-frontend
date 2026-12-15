"use client";

import { useState } from "react";

import { reviewChanged } from "@/components/AppShell";
import { api } from "@/lib/api";
import type { Category, Transaction } from "@/lib/types";

/** Change a transaction's category in place. A change is a correction the categorizer learns from. */
export function CategorySelect({ txn, categories, onSaved }: {
  txn: Transaction;
  categories: Category[];
  onSaved: (t: Transaction) => void;
}) {
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const value = txn.needs_review ? "" : txn.category ?? "";

  async function change(category: string) {
    if (!category) return;
    setState("saving");
    try {
      const res = await api<{ transaction: Transaction }>(`/transactions/${txn.id}`, { method: "PATCH", json: { category } });
      onSaved(res.transaction);
      setState("saved");
      reviewChanged();
      setTimeout(() => setState("idle"), 1500);
    } catch {
      setState("error");
    }
  }

  return (
    <div className="flex items-center gap-2">
      <select
        aria-label={`Category for ${txn.merchant_clean}`}
        value={value}
        onChange={(e) => change(e.target.value)}
        disabled={state === "saving"}
        className={`h-8.5 max-w-44 rounded-full border px-3 text-xs font-medium focus:outline-none ${
          txn.needs_review ? "border-[#f0c99a] bg-review-bg text-review" : "border-transparent bg-accent-soft text-green-deep hover:border-[#b5e3cc]"
        }`}
      >
        {txn.needs_review ? <option value="">{`Review: ${txn.category ?? "none"}`}</option> : null}
        {categories.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
      </select>
      <span aria-live="polite" className="text-[11px] text-muted">
        {state === "saving" ? "Saving…" : state === "saved" ? "Saved" : state === "error" ? <span className="text-high">Failed</span> : null}
      </span>
    </div>
  );
}
