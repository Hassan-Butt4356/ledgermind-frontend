"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { AuthTabs } from "@/components/AuthTabs";
import { Alert, Button, Field, inputClass } from "@/components/ui";
import { session } from "@/lib/api";

const MIN_PASSWORD = 8; // the backend's AUTH_MIN_PASSWORD default; the server has the final say

export default function RegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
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
      await session("register", { email, password });
      router.replace("/import?welcome=1");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the account.");
      setBusy(false);
    }
  }

  return (
    <>
      <AuthTabs active="register" />
      <div className="flex flex-col gap-2">
        <h2 className="text-3xl font-semibold tracking-tight text-primary">Create your account</h2>
        <p className="text-[15px] text-muted">Your statements and reports stay visible to you only.</p>
      </div>
      <form onSubmit={submit} className="flex flex-col gap-4.5">
        <Field label="Email">
          <input className={inputClass} type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Password" hint={`At least ${MIN_PASSWORD} characters.`}>
          <input className={inputClass} type="password" autoComplete="new-password" minLength={MIN_PASSWORD} required value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <Field label="Repeat password">
          <input className={inputClass} type="password" autoComplete="new-password" minLength={MIN_PASSWORD} required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </Field>
        {error ? <Alert>{error}</Alert> : null}
        <Button type="submit" disabled={busy} className="h-12.5 text-[15px]">{busy ? "Creating account…" : "Create account"}</Button>
      </form>
      <p className="border-t border-line pt-5 text-[13px] text-muted">
        Already registered? <Link href="/login" className="font-semibold text-green-text hover:underline">Log in</Link>.
      </p>
    </>
  );
}
