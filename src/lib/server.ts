import "server-only";

/** Name of the HttpOnly cookie that holds the backend JWT. The browser's scripts never see it. */
export const SESSION_COOKIE = "lm_session";

/** Where the FastAPI backend listens, as seen from this Next.js server. */
export function backendUrl(): string {
  return (process.env.BACKEND_URL ?? "http://localhost:8000").replace(/\/+$/, "");
}

/**
 * Refuse cross-site writes: a state-changing request must come from this site's own pages.
 * SameSite=Lax already keeps the cookie off cross-site POSTs; this is the second lock.
 */
export function isSameOrigin(request: Request): boolean {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return true;
  const origin = request.headers.get("origin");
  if (!origin) return true; // same-origin fetches from older browsers may omit it
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** Headers that tell the backend who the real client is (its login rate limit counts per IP). */
export function forwardedFor(request: Request): Record<string, string> {
  const xff = request.headers.get("x-forwarded-for") ?? request.headers.get("x-real-ip");
  return xff ? { "x-forwarded-for": xff } : {};
}

/** Use the Secure cookie flag when the site is served over HTTPS. */
export function isHttps(request: Request): boolean {
  const proto = request.headers.get("x-forwarded-proto") ?? new URL(request.url).protocol.replace(":", "");
  return proto === "https";
}
