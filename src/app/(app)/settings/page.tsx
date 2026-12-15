"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { Alert, Button, Card, Field, Label, PageHeader, inputClass } from "@/components/ui";
import { ApiError, api, session } from "@/lib/api";
import type { User } from "@/lib/types";

export default function SettingsPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<User>("/auth/me").then(setUser).catch(() => null);
  }, []);

  async function changePassword(e: FormEvent) {
    e.preventDefault();
    if (next !== repeat) return setMsg({ tone: "error", text: "The two new passwords do not match." });
    setBusy(true);
    setMsg(null);
    try {
      await api("/auth/password", { method: "POST", json: { current_password: current, new_password: next } });
      setMsg({ tone: "success", text: "Password changed. Other devices have been logged out; this one stays signed in." });
      setCurrent("");
      setNext("");
      setRepeat("");
    } catch (err) {
      const text = err instanceof ApiError && err.status === 429
        ? "Too many wrong attempts. Wait a few minutes and try again."
        : err instanceof Error ? err.message : "Could not change the password.";
      setMsg({ tone: "error", text });
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await session("logout").catch(() => null);
    router.replace("/login");
  }

  return (
    <>
      <PageHeader title="Settings" subtitle="Your account and sign-in." />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="flex flex-col gap-4">
          <h2 className="text-[17px] font-semibold">Account</h2>
          <div className="flex flex-col gap-1"><Label>Email</Label><span className="text-[15px]">{user?.email ?? "…"}</span></div>
          <div className="flex flex-col gap-1"><Label>Member since</Label><span className="text-[15px]">{user ? new Date(user.created_at).toLocaleDateString(undefined, { dateStyle: "long" }) : "…"}</span></div>
          <Button variant="danger" onClick={logout} className="mt-2 self-start">Log out</Button>
        </Card>
        <Card className="flex flex-col gap-4 xl:col-span-2">
          <h2 className="text-[17px] font-semibold">Change password</h2>
          <form onSubmit={changePassword} className="flex max-w-md flex-col gap-4">
            <Field label="Current password">
              <input className={inputClass} type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} />
            </Field>
            <Field label="New password" hint="At least 8 characters.">
              <input className={inputClass} type="password" autoComplete="new-password" minLength={8} required value={next} onChange={(e) => setNext(e.target.value)} />
            </Field>
            <Field label="Repeat new password">
              <input className={inputClass} type="password" autoComplete="new-password" minLength={8} required value={repeat} onChange={(e) => setRepeat(e.target.value)} />
            </Field>
            {msg ? <Alert tone={msg.tone}>{msg.text}</Alert> : null}
            <Button type="submit" disabled={busy} className="self-start">{busy ? "Saving…" : "Change password"}</Button>
          </form>
        </Card>
      </div>
    </>
  );
}
