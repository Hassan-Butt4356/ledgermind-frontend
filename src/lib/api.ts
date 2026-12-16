"use client";

/** An error the backend explained; `message` is ready to show to the user. */
export class ApiError extends Error {
  constructor(public status: number, message: string, public retryAfter?: number) {
    super(message);
  }
}

type FastApiDetail = string | { msg: string; loc?: (string | number)[] }[] | undefined;

/** FastAPI sends `detail` as a string, or as a list of validation errors. */
export function detailMessage(detail: FastApiDetail, fallback: string): string {
  if (typeof detail === "string") return detail.charAt(0).toUpperCase() + detail.slice(1);
  if (Array.isArray(detail) && detail.length) {
    return detail.map((d) => d.msg.replace(/^Value error, /, "")).join(". ");
  }
  return fallback;
}

let redirecting = false;

/**
 * A full page load, for whenever the session starts or ends: the browser shows its loading state
 * (the first visit to a page can take seconds in dev), and no page cached for the previous
 * session survives in the client router.
 */
export function reloadTo(path: string): void {
  window.location.replace(new URL(path, window.location.origin).href);
}

/** The session is gone (expired, revoked, server restarted): drop the cookie and go to the login page. */
async function sessionEnded(): Promise<never> {
  if (!redirecting) {
    redirecting = true;
    await fetch("/api/session/logout", { method: "POST" }).catch(() => null);
    const next = encodeURIComponent(window.location.pathname + window.location.search);
    reloadTo(`/login?next=${next}&expired=1`);
  }
  return new Promise<never>(() => {}); // the page is navigating away
}

/** Call the backend through this site's /api proxy. JSON in, JSON out. */
export async function api<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, headers, ...rest } = init;
  const res = await fetch(`/api${path}`, {
    ...rest,
    headers: json !== undefined ? { "content-type": "application/json", ...headers } : headers,
    body: json !== undefined ? JSON.stringify(json) : rest.body,
    cache: "no-store",
  });
  if (res.status === 401 && !path.startsWith("/auth/password")) return sessionEnded();
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const retry = Number(res.headers.get("retry-after")) || undefined;
    throw new ApiError(res.status, detailMessage(body.detail, `Request failed (${res.status})`), retry);
  }
  return body as T;
}

/** POST to one of the /api/session routes (login, register, logout). */
export async function session<T>(action: "login" | "register" | "logout", json?: unknown): Promise<T> {
  const res = await fetch(`/api/session/${action}`, {
    method: "POST",
    headers: json ? { "content-type": "application/json" } : undefined,
    body: json ? JSON.stringify(json) : undefined,
  });
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const retry = Number(res.headers.get("retry-after")) || undefined;
    throw new ApiError(res.status, detailMessage(body.detail, `Request failed (${res.status})`), retry);
  }
  return body as T;
}
