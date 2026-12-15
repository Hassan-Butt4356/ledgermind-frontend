"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

import { Alert, Button, Field, inputClass } from "@/components/ui";
import { ApiError, api } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api("/auth/password-reset/request", { method: "POST", json: { email } });
      setSent(true);
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) setError("Too many requests. Please wait a few minutes and try again.");
      else setError(err instanceof Error ? err.message : "Could not send the link.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="flex flex-col gap-2">
        <h2 className="text-3xl font-semibold tracking-tight text-primary">Reset your password</h2>
        <p className="text-[15px] text-muted">We will email you a link that works once, for a short time.</p>
      </div>
      {sent ? (
        <Alert tone="success">If an account uses {email}, a reset link is on its way. Check your inbox.</Alert>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-4.5">
          <Field label="Email">
            <input className={inputClass} type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          {error ? <Alert>{error}</Alert> : null}
          <Button type="submit" disabled={busy} className="h-12.5 text-[15px]">{busy ? "Sending…" : "Send reset link"}</Button>
        </form>
      )}
      <p className="border-t border-line pt-5 text-[13px] text-muted">
        <Link href="/login" className="font-semibold text-green-text hover:underline">Back to log in</Link>
      </p>
    </>
  );
}
