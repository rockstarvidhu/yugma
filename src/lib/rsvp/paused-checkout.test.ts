// @vitest-environment node
vi.mock("server-only", () => ({}));
import { afterEach, expect, it, vi } from "vitest";
import { checkoutMode } from "@/lib/checkout/mode";
import { publishingMode, existingPublicationMode } from "@/lib/publish/store";
import { invitationRsvpMode, templateHasOwnerResponses } from "./store";
afterEach(() => vi.unstubAllEnvs());
it("keeps paid invitation RSVPs available while production purchases and publishing are disabled", () => {
  for (const [key, value] of Object.entries({
    VERCEL_ENV: "production",
    YUGMA_PAYMENT_MODE: "disabled",
    YUGMA_ENABLE_LIVE_CHECKOUT: "false",
    SITE_URL: "https://www.yugma.co.in",
    SUPABASE_URL: "https://dmdmbypjaxbrmjtamogs.supabase.co",
    SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fixture",
    SUPABASE_SECRET_KEY: "sb_secret_fixture",
    STAGING_INVITATION_PUBLISHING: "false",
    CHECKOUT_STAGING_POLICIES: "false",
  }))
    vi.stubEnv(key, value);
  expect(checkoutMode()).toBeNull();
  expect(publishingMode()).toBeNull();
  expect(invitationRsvpMode()).toBe("live");
  for (const key of "noor kalyani scribbled-with-love mazha nayanakavya all-of-us contact-sheet wedding-issue under-the-same-sky after-hours wedding-gazette vow-in-velvet the-terrace temple-vows baptism the-long-way".split(
    " ",
  ))
    expect(templateHasOwnerResponses(key), key).toBe(true);
  expect(templateHasOwnerResponses("unknown")).toBe(false);
  vi.stubEnv("VERCEL_ENV", "preview");
  expect(existingPublicationMode()).toBeNull();
  vi.stubEnv("VERCEL_ENV", "production");
  vi.stubEnv("SUPABASE_URL", "https://lwmctunvljdwpxlxmfdl.supabase.co");
  expect(existingPublicationMode()).toBeNull();
});
