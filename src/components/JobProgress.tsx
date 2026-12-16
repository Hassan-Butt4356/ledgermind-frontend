"use client";

import { useEffect, useState } from "react";

import { reviewChanged } from "@/components/AppShell";
import { notificationsChanged } from "@/components/Notifications";
import { Alert, ButtonLink, Spinner } from "@/components/ui";
import { api } from "@/lib/api";
import type { ImportJob } from "@/lib/types";

/** Poll an import or recategorize job every second until it finishes. */
export function JobProgress({ jobId, onDone }: { jobId: number; onDone?: (job: ImportJob) => void }) {
  const [job, setJob] = useState<ImportJob | null>(null);

  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      try {
        const j = await api<ImportJob>(`/imports/${jobId}`);
        if (stop) return;
        setJob(j);
        if (j.status === "done" || j.status === "failed") {
          reviewChanged();
          notificationsChanged();
          onDone?.(j);
          return;
        }
      } catch {
        /* keep polling through a blip */
      }
      timer = setTimeout(tick, 1000);
    };
    tick();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [jobId, onDone]);

  if (!job) return <div className="flex items-center gap-3 text-sm text-muted"><Spinner />Starting…</div>;
  if (job.status === "failed") return <Alert>{job.filename} failed: {job.error ?? "unknown error"}</Alert>;
  const pct = Math.round(job.progress * 100);
  return (
    <div className="flex flex-col gap-3" aria-live="polite">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium">{job.status === "done" ? "Done" : job.status === "queued" ? "Waiting to start…" : "Categorizing…"}</span>
        <span className="num text-muted">{pct}%</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-line-3" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Import progress">
        <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>
      <p className="num text-[13px] text-muted">
        {job.inserted} new rows{job.duplicates ? `, ${job.duplicates} already imported (skipped)` : ""} of {job.rows}.
        {job.status !== "done" ? " Rules and similar past examples go first; the AI handles the rest, which can take a few minutes." : ""}
      </p>
      {job.status === "done" ? (
        <div className="flex flex-wrap gap-2.5">
          <ButtonLink href="/dashboard">Open the dashboard</ButtonLink>
          <ButtonLink href="/review" variant="secondary">Check the review queue</ButtonLink>
        </div>
      ) : null}
    </div>
  );
}
