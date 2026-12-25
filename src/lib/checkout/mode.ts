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

// Verify notifications for existing orders independently of permission to create orders.
export function webhookMode() {
  const mode = checkoutMode();
  if (mode) return mode;
  if (
    process.env.VERCEL_ENV === "production" &&
    process.env.YUGMA_PAYMENT_MODE === "disabled" &&
    process.env.YUGMA_ENABLE_LIVE_CHECKOUT === "false" &&
    configuredSiteOrigin()?.origin === "https://www.yugma.co.in" &&
    process.env.SUPABASE_URL === "https://dmdmbypjaxbrmjtamogs.supabase.co" &&
    process.env.RAZORPAY_KEY_ID?.startsWith("rzp_live_") &&
    process.env.RAZORPAY_KEY_ID === process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID &&
    process.env.RAZORPAY_KEY_SECRET &&
    (process.env.RAZORPAY_WEBHOOK_SECRET?.length ?? 0) >= 32 &&
    process.env.STAGING_INVITATION_PUBLISHING !== "true" &&
    process.env.CHECKOUT_STAGING_POLICIES !== "true"
  )
    return "live";
  return null;
}
