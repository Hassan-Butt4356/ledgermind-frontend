"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";

import { Alert, Button, Field, inputClass } from "@/components/ui";
import { api } from "@/lib/api";

function ResetForm() {
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (password !== confirm) return setError("The two passwords do not match.");
    setBusy(true);
    setError(null);
    try {
      await api("/auth/password-reset/confirm", { method: "POST", json: { token, new_password: password } });
      router.replace("/login?reset=1");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reset the password.");
      setBusy(false);
    }
  }

  return (
    <>
      <div className="flex flex-col gap-2">
        <h2 className="text-3xl font-semibold tracking-tight text-primary">Choose a new password</h2>
        <p className="text-[15px] text-muted">Every device signed in to this account will be logged out.</p>
      </div>
      {!token ? (
        <Alert>This page needs the link from the reset email. <Link href="/forgot-password" className="font-semibold underline">Ask for a new link</Link>.</Alert>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-4.5">
          <Field label="New password" hint="At least 8 characters.">
            <input className={inputClass} type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <Field label="Repeat new password">
            <input className={inputClass} type="password" autoComplete="new-password" minLength={8} required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </Field>
          {error ? <Alert>{error} {error.includes("expired") ? <Link href="/forgot-password" className="font-semibold underline">Ask for a new link</Link> : null}</Alert> : null}
          <Button type="submit" disabled={busy} className="h-12.5 text-[15px]">{busy ? "Saving…" : "Set new password"}</Button>
        </form>
      )}
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetForm />
    </Suspense>
  );
}
