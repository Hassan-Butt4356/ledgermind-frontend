"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";

import { api, session, reloadTo } from "@/lib/api";
import type { User } from "@/lib/types";
import { Icon } from "@/components/ui";
import { NotificationBell } from "@/components/Notifications";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: Icon.dashboard },
  { href: "/transactions", label: "Transactions", icon: Icon.list },
  { href: "/import", label: "Import", icon: Icon.upload },
];
const AI_NAV = [
  { href: "/reports", label: "Reports", icon: Icon.sparkle },
  { href: "/ask", label: "Ask your data", icon: Icon.chat },
  { href: "/review", label: "Review queue", icon: Icon.check, badge: true },
];

/** Pages fire this after a change that can move the review count. */
export const REVIEW_CHANGED = "lm:review-changed";
export function reviewChanged() {
  window.dispatchEvent(new Event(REVIEW_CHANGED));
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [review, setReview] = useState<number | null>(null);

  const loadReview = useCallback(() => {
    api<{ needs_review: number }>("/transactions/review-count").then((r) => setReview(r.needs_review)).catch(() => null);
  }, []);

  useEffect(() => {
    api<User>("/auth/me").then(setUser).catch(() => null);
    loadReview();
    window.addEventListener(REVIEW_CHANGED, loadReview);
    return () => window.removeEventListener(REVIEW_CHANGED, loadReview);
  }, [loadReview]);

  async function logout() {
    await session("logout").catch(() => null);
    reloadTo("/login");
  }

  const link = (item: { href: string; label: string; icon: ReactNode; badge?: boolean }) => {
    const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={`flex h-11 shrink-0 items-center gap-3 rounded-control px-3.5 text-sm font-medium ${
          active ? "bg-primary-hover text-white" : "text-nav-text hover:bg-primary-hover/60 hover:text-white"
        }`}
      >
        {item.icon}
        {item.label}
        {item.badge && review ? (
          <span className="num ml-auto grid h-5.5 min-w-6 place-items-center rounded-full bg-accent px-1.5 text-xs font-bold text-[#08231c]">
            {review}
          </span>
        ) : null}
      </Link>
    );
  };

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <nav aria-label="Main" className="flex shrink-0 flex-col gap-1.5 bg-primary px-4 py-5 lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:py-7">
        <div className="flex items-center justify-between gap-2 pb-3 lg:pb-6">
          <Link href="/dashboard" className="flex items-center gap-2.5 px-3.5 text-lg font-semibold text-white">
            <span className="text-white">{Icon.logo}</span>LedgerMind
          </Link>
          <NotificationBell />
        </div>
        <div className="flex gap-1.5 overflow-x-auto lg:flex-col">
          {NAV.map(link)}
          <div className="hidden px-3.5 pt-4 pb-1 text-[11px] font-semibold tracking-[0.1em] text-[#8fb3a6] lg:block">AI</div>
          {AI_NAV.map(link)}
          {link({ href: "/settings", label: "Settings", icon: Icon.settings })}
          {user?.is_admin ? (
            <>
              <div className="hidden px-3.5 pt-4 pb-1 text-[11px] font-semibold tracking-[0.1em] text-[#8fb3a6] lg:block">ADMIN</div>
              {link({ href: "/admin", label: "LLM usage", icon: Icon.gauge })}
            </>
          ) : null}
        </div>
        <div className="mt-auto hidden flex-col gap-2 border-t border-[#2a5a4e] px-3.5 pt-4 lg:flex">
          <span className="truncate text-sm font-medium text-white" title={user?.email}>{user?.email ?? " "}</span>
          <button onClick={logout} className="self-start text-[13px] font-medium text-nav-text underline-offset-4 hover:text-white hover:underline">
            Log out
          </button>
        </div>
      </nav>
      <main className="min-w-0 flex-1 px-5 py-7 sm:px-8 lg:px-10 lg:py-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-6">{children}</div>
      </main>
    </div>
  );
}
