import "server-only";

import { cookies } from "next/headers";

import { SESSION_COOKIE, backendUrl, forwardedFor, isHttps, isSameOrigin } from "@/lib/server";

type TokenOut = { access_token: string; expires_at: string; user: { id: number; email: string; created_at: string } };

/**
 * POST the credentials to /auth/login or /auth/register and keep the returned JWT in an
 * HttpOnly cookie. The browser gets the user, never the token.
 */
export async function startSession(request: Request, path: "/auth/login" | "/auth/register"): Promise<Response> {
  if (!isSameOrigin(request)) return Response.json({ detail: "cross-site request refused" }, { status: 403 });
  const res = await fetch(`${backendUrl()}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", ...forwardedFor(request) },
    body: await request.text(),
    cache: "no-store",
  }).catch(() => null);
  if (!res) return Response.json({ detail: "the LedgerMind server is not reachable" }, { status: 502 });
  if (!res.ok) {
    return new Response(await res.text(), {
      status: res.status,
      headers: { "content-type": res.headers.get("content-type") ?? "application/json",
        ...(res.headers.get("retry-after") ? { "retry-after": res.headers.get("retry-after")! } : {}) },
    });
  }
  const body = (await res.json()) as TokenOut;
  (await cookies()).set(SESSION_COOKIE, body.access_token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps(request),
    path: "/",
    expires: new Date(body.expires_at),
  });
  return Response.json({ user: body.user, expires_at: body.expires_at }, { status: res.status });
}
