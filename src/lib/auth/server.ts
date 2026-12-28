import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createAuthClient, getSupabaseConfig } from "./client";
import { customerReturnPath } from "./studio-path";

// Only share the read-only client within a single React server render.
// Mutations and session refreshes must always use their own cookie writer.
const readClient = cache(() => serverClient(false));

export function getServerAuth({ writeCookies = false } = {}) {
  return writeCookies ? serverClient(true) : readClient();
}

async function serverClient(writeCookies: boolean) {
  // Keep guards request-time even when credentials are only set at runtime.
  const store = await cookies();
  const config = getSupabaseConfig();
  if (!config) return null;

  return createAuthClient(config, {
    getAll: () => store.getAll(),
    setAll: (updates) => {
      // The proxy handles refresh cookies before a Server Component renders.
      if (writeCookies)
        for (const { name, value, options } of updates)
          store.set(name, value, options);
    },
  });
}

// Share the claims check only within one server render. Mutations still verify a fresh session.
export const getStudioUser = cache(async function getStudioUser() {
  const client = await getServerAuth();
  if (!client) return null;

  const { data, error } = await client.auth.getClaims();
  const claims = data?.claims;
  if (
    error ||
    !claims?.sub ||
    claims.role !== "authenticated" ||
    claims.is_anonymous === true
  )
    return null;

  const email = typeof claims.email === "string" ? claims.email : undefined;
  const name =
    typeof claims.user_metadata?.full_name === "string"
      ? claims.user_metadata.full_name.trim().slice(0, 100)
      : undefined;
  return { id: claims.sub, email, ...(name ? { name } : {}) };
});

export async function getVerifiedSession() {
  const client = await getServerAuth({ writeCookies: true });
  if (!client) return null;

  const { data, error } = await client.auth.getUser();
  const user = data?.user;
  if (!error && user?.role === "authenticated" && !user.is_anonymous)
    return {
      client,
      ownerId: user.id,
      confirmedEmail: user.email_confirmed_at ? user.email : undefined,
    };
  if (error?.status && error.status >= 500) throw error;
  return null;
}

export async function requireStudioUser(returnTo: string) {
  const user = await getStudioUser();
  if (!user)
    redirect(
      `/sign-in?next=${encodeURIComponent(customerReturnPath(returnTo) ?? "/studio")}`,
    );
  return user;
}
