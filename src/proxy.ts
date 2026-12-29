import { NextResponse, type NextRequest } from "next/server";
import { createAuthClient, getSupabaseConfig } from "@/lib/auth/client";
import { reportPolicy } from "@/lib/document-policy";

export async function proxy(request: NextRequest) {
  // Next reads the request policy to stamp its framework scripts. Always
  // replace caller-provided policies, including after a session refresh.
  const document =
    request.method === "GET" &&
    !request.headers.has("rsc") &&
    !request.headers.has("next-router-prefetch");
  const policy = document
    ? reportPolicy("app", crypto.randomUUID().replaceAll("-", ""))
    : null;
  if (policy) {
    request.headers.set("Content-Security-Policy", policy.value);
    request.headers.delete(policy.key);
  }
  let response = NextResponse.next({ request });
  // These public documents never needed a Supabase session refresh.
  if (
    /^\/(?:demo|i|guides|policies|support)(?:\/|$)/.test(
      request.nextUrl.pathname,
    ) ||
    request.nextUrl.pathname === "/reset-password/verify"
  ) {
    if (policy) response.headers.set(policy.key, policy.value);
    return response;
  }
  const config = getSupabaseConfig();
  if (config) {
    const client = createAuthClient(config, {
      getAll: () => request.cookies.getAll(),
      setAll: (updates, headers) => {
        for (const { name, value } of updates) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of updates)
          response.cookies.set(name, value, options);
        for (const [name, value] of Object.entries(headers))
          response.headers.set(name, value);
      },
    });
    await client.auth.getClaims();
  }
  if (policy) response.headers.set(policy.key, policy.value);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: [
    "/",
    "/templates/:path*",
    "/account",
    "/favourites",
    "/cart",
    "/sign-in",
    "/reset-password",
    "/reset-password/verify",
    "/i/:slug",
    "/guides/:topic",
    "/policies/:policy",
    "/support",
    "/demo/:slug/devices",
    "/demo/:slug/personalise",
    // Static full-screen demo documents retain their build-time caching.
    {
      source: "/demo/:slug",
      missing: [
        { type: "query", key: "view", value: "full" },
        { type: "query", key: "personalize", value: "1" },
      ],
    },
    "/studio/:path*",
    "/account/:path*",
    "/create/:path*",
    "/checkout/:path*",
    "/publish/:path*",
  ],
};
