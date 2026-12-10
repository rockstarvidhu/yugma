import "server-only";
import { checkoutMode } from "@/lib/checkout/mode";

export function supportMailbox() {
  const email = (
    process.env.STOREFRONT_SUPPORT_EMAIL ||
    (checkoutMode() === "test" ? process.env.CHECKOUT_SUPPORT_EMAIL : "")
  )?.trim();
  return email && /^[^?&#\s@]+@[^?&#\s@]+\.[^?&#\s@]+$/.test(email)
    ? email
    : undefined;
}

function approvedPolicyUrl(value: string | undefined) {
  const url = value && URL.parse(value);
  return url && url.protocol === "https:" && !url.username && !url.password
    ? url.href
    : undefined;
}

export function livePolicyLinks() {
  return {
    privacy: approvedPolicyUrl(process.env.YUGMA_LIVE_PRIVACY_URL),
    terms:
      approvedPolicyUrl(process.env.YUGMA_LIVE_TERMS_URL) ?? "/policies/terms",
    "delivery-refunds":
      approvedPolicyUrl(process.env.YUGMA_LIVE_DELIVERY_REFUNDS_URL) ??
      "/policies/delivery-refunds",
  };
}
