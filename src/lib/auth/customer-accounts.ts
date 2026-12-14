import "server-only";
import { configuredSiteOrigin } from "@/lib/site-metadata";
import { getSupabaseConfig } from "./client";

export function customerAccountOrigin() {
  const origin = configuredSiteOrigin();
  if (!origin || !getSupabaseConfig()) return null;
  if (process.env.STAGING_INVITATION_PUBLISHING === "true") return origin;
  return process.env.YUGMA_CUSTOMER_SIGNUP === "true" &&
    origin.protocol === "https:" &&
    (!process.env.VERCEL_ENV || process.env.VERCEL_ENV === "production")
    ? origin
    : null;
}

export function googleSignInOrigin() {
  return process.env.YUGMA_GOOGLE_SIGN_IN === "true"
    ? customerAccountOrigin()
    : null;
}

export const recoveryCookie = "yugma-password-recovery";
