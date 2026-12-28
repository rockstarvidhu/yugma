import { guides } from "@/lib/wedding-guides";
// @vitest-environment node
import { afterEach, beforeEach, it, vi, expect } from "vitest";
import sitemap from "./sitemap";
import robots from "./robots";
import { getStorefrontCatalogue } from "@/lib/storefront-catalogue";
vi.mock("server-only", () => ({}));
beforeEach(() => {
  for (const [name, value] of Object.entries({
    SITE_URL: "https://example.com",
    VERCEL_ENV: "production",
    YUGMA_ALLOW_INDEXING: "true",
    YUGMA_PAYMENT_MODE: "live",
    CHECKOUT_STAGING_POLICIES: "false",
    STAGING_INVITATION_PUBLISHING: "false",
    YUGMA_LIVE_PRIVACY_URL: "https://example.com/policies/privacy",
    YUGMA_LIVE_TERMS_URL: "https://elsewhere.example/terms",
    YUGMA_LIVE_DELIVERY_REFUNDS_URL:
      "https://example.com/policies/delivery-refunds",
  }))
    vi.stubEnv(name, value);
});
afterEach(() => vi.unstubAllEnvs());
it("lists every public design once, excluding private screens and redirected policies", () => {
  const paths = [
    "/",
    "/templates",
    "/support",
    ...guides.map((g) => "/guides/" + g.slug),
    "/policies/privacy",
    "/policies/delivery-refunds",
    ...getStorefrontCatalogue().map((t) => "/templates/" + t.templateId),
  ];
  expect(
    sitemap()
      .map((e) => e.url)
      .sort(),
  ).toEqual(paths.map((p) => "https://example.com" + p).sort());
  expect(new Set(paths).size).toBe(paths.length);
  expect(robots().sitemap).toBe("https://example.com/sitemap.xml");
});
it.each([
  ["VERCEL_ENV", "preview"],
  ["YUGMA_ALLOW_INDEXING", "false"],
  ["STAGING_INVITATION_PUBLISHING", "true"],
])("keeps %s=%s out of search", (key, value) => {
  vi.stubEnv(key, value);
  expect(sitemap()).toEqual([]);
  expect(robots().rules).toEqual({ userAgent: "*", disallow: "/" });
});
