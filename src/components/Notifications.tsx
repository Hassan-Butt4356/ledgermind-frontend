"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { Icon } from "@/components/ui";
import { api } from "@/lib/api";
import { timeAgo } from "@/lib/format";
import type { AppNotification, NotificationList } from "@/lib/types";

const POLL_MS = 15_000;
const TOAST_MS = 8_000;

/** Pages fire this when they see a background job finish, so the bell updates at once. */
export const NOTIFICATIONS_CHANGED = "lm:notifications-changed";
export function notificationsChanged() {
  window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED));
}

function KindIcon({ kind }: { kind: string }) {
  const failed = kind.endsWith("_failed");
  return (
    <span className={`grid size-10 shrink-0 place-items-center rounded-full ${failed ? "bg-high-bg text-high" : "bg-accent-soft text-green-deep"}`}>
      {failed ? Icon.warn : kind.startsWith("import") ? Icon.upload : Icon.sparkle}
    </span>
  );
}

/** The bell with its unread badge, the dropdown list, and a toast when something new arrives. */
export function NotificationBell() {
  const router = useRouter();
  const [data, setData] = useState<NotificationList | null>(null);
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<AppNotification | null>(null);
  const newestSeen = useRef<number | null>(null); // null until the first load, so old ones never toast
  const box = useRef<HTMLDivElement>(null);

  const load = useCallback(() => {
    api<NotificationList>("/notifications").then((d) => {
      setData(d);
      const newest = d.items[0];
      if (newestSeen.current !== null && newest && newest.id > newestSeen.current && !newest.read) setToast(newest);
      newestSeen.current = newest?.id ?? 0;
    }).catch(() => null);
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(() => { if (document.visibilityState === "visible") load(); }, POLL_MS);
    window.addEventListener(NOTIFICATIONS_CHANGED, load);
    window.addEventListener("focus", load);
    return () => {
      clearInterval(timer);
      window.removeEventListener(NOTIFICATIONS_CHANGED, load);
      window.removeEventListener("focus", load);
    };
  }, [load]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function openItem(n: AppNotification) {
    if (!n.read) {
      api(`/notifications/${n.id}/read`, { method: "POST" }).catch(() => null);
      setData((d) => d && { unread: Math.max(0, d.unread - 1), items: d.items.map((x) => (x.id === n.id ? { ...x, read: true } : x)) });
    }
    setOpen(false);
    setToast(null);
    if (n.link) router.push(n.link);
  }

  async function markAll() {
    await api("/notifications/read-all", { method: "POST" }).catch(() => null);
    setData((d) => d && { unread: 0, items: d.items.map((x) => ({ ...x, read: true })) });
  }

  const unread = data?.unread ?? 0;
  return (
    <>
      <div ref={box} className="relative">
        <button
          type="button"
          onClick={() => { if (!open) load(); setOpen(!open); }}
          aria-expanded={open}
          aria-haspopup="true"
          aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
          className="relative grid size-10 place-items-center rounded-full text-nav-text hover:bg-primary-hover hover:text-white aria-expanded:bg-primary-hover aria-expanded:text-white"
        >
          {Icon.bell}
          {unread ? (
            <span className="num absolute -top-0.5 -right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-high px-1 text-[11px] font-bold text-white ring-2 ring-primary">
              {unread > 9 ? "9+" : unread}
            </span>
          ) : null}
        </button>

        {open ? (
          <div className="absolute top-12 right-0 z-50 flex w-[min(24rem,calc(100vw-2rem))] flex-col rounded-card border border-line bg-surface text-ink shadow-xl lg:right-auto lg:left-0">
            <div className="flex items-center justify-between px-4 pt-4 pb-2">
              <h2 className="text-lg font-semibold">Notifications</h2>
              <button type="button" onClick={markAll} disabled={!unread}
                className="text-[13px] font-medium text-green-text hover:underline disabled:text-muted disabled:no-underline">
                Mark all as read
              </button>
            </div>
            {!data?.items.length ? (
              <p className="px-4 pt-2 pb-6 text-sm text-muted">Nothing yet. You will get a notification here when a report or an import finishes.</p>
            ) : (
              <ul className="flex max-h-[28rem] flex-col overflow-y-auto px-2 pb-2">
                {data.items.map((n) => (
                  <li key={n.id}>
                    <button type="button" onClick={() => openItem(n)}
                      className={`flex w-full items-start gap-3 rounded-control px-2 py-2.5 text-left hover:bg-subtle ${n.read ? "" : "bg-accent-soft/40"}`}>
                      <KindIcon kind={n.kind} />
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className={`text-sm ${n.read ? "font-medium text-ink-2" : "font-semibold"}`}>{n.title}</span>
                        {n.body ? <span className="line-clamp-2 text-[13px] text-muted">{n.body}</span> : null}
                        <span className={`text-xs ${n.read ? "text-muted" : "font-semibold text-green-text"}`}>{timeAgo(n.created_at)}</span>
                      </span>
                      {n.read ? null : <span className="mt-4 size-2.5 shrink-0 rounded-full bg-accent"><span className="sr-only">Unread</span></span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
      </div>

      <div aria-live="polite" className="fixed right-5 bottom-5 z-50">
        {toast ? (
          <div className="flex w-[min(22rem,calc(100vw-2.5rem))] items-start gap-3 rounded-card border border-line bg-surface p-3 text-ink shadow-xl">
            <button type="button" onClick={() => openItem(toast)} className="flex min-w-0 flex-1 items-start gap-3 text-left">
              <KindIcon kind={toast.kind} />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-semibold">{toast.title}</span>
                {toast.body ? <span className="line-clamp-2 text-[13px] text-muted">{toast.body}</span> : null}
              </span>
            </button>
            <button type="button" onClick={() => setToast(null)} aria-label="Dismiss" className="grid size-7 shrink-0 place-items-center rounded-full text-muted hover:bg-subtle">✕</button>
          </div>
        ) : null}
      </div>
    </>
  );
}
