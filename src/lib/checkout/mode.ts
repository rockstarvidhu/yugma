import "server-only";
import { configuredSiteOrigin } from "@/lib/site-metadata";

export function checkoutMode() {
  const mode = process.env.YUGMA_PAYMENT_MODE || "test";
  if (mode === "test")
    return process.env.VERCEL_ENV === "production" ? null : "test";
  if (
    mode === "live" &&
    configuredSiteOrigin()?.protocol === "https:" &&
    (!process.env.VERCEL_ENV || process.env.VERCEL_ENV === "production") &&
    process.env.STAGING_INVITATION_PUBLISHING !== "true" &&
    process.env.CHECKOUT_STAGING_POLICIES !== "true"
  )
    return "live";
  return null;
}
