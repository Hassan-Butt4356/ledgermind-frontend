import { cookies } from "next/headers";
import type { NextRequest } from "next/server";

import { SESSION_COOKIE, backendUrl, forwardedFor, isSameOrigin } from "@/lib/server";

// Endpoints that return a token go through /api/session/* so the token lands in the cookie, not in page scripts.
const TOKEN_ENDPOINTS = new Set(["auth/login", "auth/register"]);
const PASS_REQUEST = ["content-type", "accept"];
const PASS_RESPONSE = ["content-type", "retry-after", "content-disposition"];

/** Forward /api/<path> to the FastAPI backend with the session's bearer token. */
async function forward(request: NextRequest, ctx: { params: Promise<{ path: string[] }> }): Promise<Response> {
  const { path } = await ctx.params;
  const joined = path.map(encodeURIComponent).join("/");
  if (TOKEN_ENDPOINTS.has(joined)) return Response.json({ detail: "use /api/session/*" }, { status: 404 });
  if (!isSameOrigin(request)) return Response.json({ detail: "cross-site request refused" }, { status: 403 });

  const headers: Record<string, string> = { ...forwardedFor(request) };
  for (const name of PASS_REQUEST) {
    const value = request.headers.get(name);
    if (value) headers[name] = value;
  }
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (token) headers.authorization = `Bearer ${token}`;

  const hasBody = !["GET", "HEAD"].includes(request.method);
  const res = await fetch(`${backendUrl()}/${joined}${request.nextUrl.search}`, {
    method: request.method,
    headers,
    body: hasBody ? request.body : undefined,
    // @ts-expect-error -- Node's fetch needs duplex to stream a request body (uploads)
    duplex: hasBody ? "half" : undefined,
    cache: "no-store",
    redirect: "manual",
  }).catch(() => null);
  if (!res) return Response.json({ detail: "the LedgerMind server is not reachable" }, { status: 502 });

  const out = new Headers();
  for (const name of PASS_RESPONSE) {
    const value = res.headers.get(name);
    if (value) out.set(name, value);
  }
  return new Response(res.status === 204 ? null : res.body, { status: res.status, headers: out });
}

export const GET = forward;
export const POST = forward;
export const PATCH = forward;
export const PUT = forward;
export const DELETE = forward;
