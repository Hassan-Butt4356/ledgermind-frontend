"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";

import { AuthTabs, safeNext } from "@/components/AuthTabs";
import { Alert, Button, Field, inputClass } from "@/components/ui";
import { ApiError, session } from "@/lib/api";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await session("login", { email, password });
      router.replace(safeNext(params.get("next")));
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) {
        const minutes = Math.max(1, Math.ceil((err.retryAfter ?? 60) / 60));
        setError(`Too many attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}, or reset your password.`);
      } else setError(err instanceof Error ? err.message : "Could not log in.");
      setBusy(false);
    }
  }

  return (
    <>
      <AuthTabs active="login" />
      <div className="flex flex-col gap-2">
        <h2 className="text-3xl font-semibold tracking-tight text-primary">Welcome back</h2>
        <p className="text-[15px] text-muted">Log in to see your statements and reports.</p>
      </div>
      {params.get("expired") ? <Alert tone="info">Your session ended. Please log in again.</Alert> : null}
      {params.get("reset") ? <Alert tone="success">Password changed. Log in with your new password.</Alert> : null}
      <form onSubmit={submit} className="flex flex-col gap-4.5">
        <Field label="Email">
          <input className={inputClass} type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label={<span className="flex justify-between"><span>Password</span><Link href="/forgot-password" className="font-medium text-green-text hover:underline">Forgot password?</Link></span>}>
          <input className={inputClass} type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        {error ? <Alert>{error}</Alert> : null}
        <Button type="submit" disabled={busy} className="h-12.5 text-[15px]">{busy ? "Logging in…" : "Log in"}</Button>
      </form>
      <p className="border-t border-line pt-5 text-[13px] leading-relaxed text-muted">
        New here? <Link href="/register" className="font-semibold text-green-text hover:underline">Create an account</Link>.
      </p>
    </>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
