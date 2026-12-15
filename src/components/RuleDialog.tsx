"use client";

import { useRef, useState, type FormEvent } from "react";

import { Alert, Button, Field, inputClass } from "@/components/ui";
import { api } from "@/lib/api";
import type { Category } from "@/lib/types";

/** "Add rule" button and its dialog: a regex on the bank text that always picks a category. */
export function RuleDialog({ categories }: { categories: Category[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [pattern, setPattern] = useState("");
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState(50);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      await api("/rules", { method: "POST", json: { pattern, category, priority } });
      setMsg({ tone: "success", text: "Rule saved. It applies to new imports and to rows you re-run from the review queue." });
      setPattern("");
    } catch (err) {
      setMsg({ tone: "error", text: err instanceof Error ? err.message : "Could not save the rule." });
    }
  }

  return (
    <>
      <Button variant="secondary" onClick={() => { setMsg(null); ref.current?.showModal(); }}>Add rule</Button>
      <dialog ref={ref} className="m-auto w-[min(92vw,460px)] rounded-card border border-line bg-surface p-0 text-ink backdrop:bg-ink/40">
        <form onSubmit={submit} className="flex flex-col gap-4 p-6">
          <h2 className="text-lg font-semibold text-primary">Add a categorization rule</h2>
          <p className="text-[13px] leading-relaxed text-muted">A rule is a regular expression matched against the bank&apos;s description. Rules run before the AI and apply only to your account.</p>
          <Field label="Pattern" hint="Example: ^CAREEM or K-?ELECTRIC">
            <input className={`${inputClass} font-mono text-sm`} required value={pattern} onChange={(e) => setPattern(e.target.value)} />
          </Field>
          <Field label="Category">
            <select className={inputClass} required value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="" disabled>Choose…</option>
              {categories.map((c) => <option key={c.name}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Priority" hint="Higher runs first.">
            <input className={inputClass} type="number" value={priority} onChange={(e) => setPriority(Number(e.target.value))} />
          </Field>
          {msg ? <Alert tone={msg.tone}>{msg.text}</Alert> : null}
          <div className="flex justify-end gap-2.5">
            <Button type="button" variant="secondary" onClick={() => ref.current?.close()}>Close</Button>
            <Button type="submit">Save rule</Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
