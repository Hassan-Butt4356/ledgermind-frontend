import { cookies } from "next/headers";

import { SESSION_COOKIE, backendUrl, isSameOrigin } from "@/lib/server";

/** Revoke the token on the backend (best effort) and drop the cookie. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return Response.json({ detail: "cross-site request refused" }, { status: 403 });
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await fetch(`${backendUrl()}/auth/logout`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
      cache: "no-store",
    }).catch(() => null);
  }
  jar.delete(SESSION_COOKIE);
  return new Response(null, { status: 204 });
}
