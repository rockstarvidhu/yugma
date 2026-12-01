import { afterEach, describe, expect, it, vi } from "vitest";
import {
  configuredSiteOrigin,
  publicIndexingEnabled,
  siteMetadataBase,
} from "./site-metadata";

afterEach(() => vi.unstubAllEnvs());

describe("public site indexing", () => {
  function productionSettings() {
    vi.stubEnv("SITE_URL", "https://weddings.example.test/");
    vi.stubEnv("YUGMA_ALLOW_INDEXING", "true");
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("CHECKOUT_STAGING_POLICIES", "false");
    vi.stubEnv("STAGING_INVITATION_PUBLISHING", "false");
  }

  it("requires explicit approval and an HTTPS production origin", () => {
    productionSettings();
    expect(publicIndexingEnabled()).toBe(true);
    vi.stubEnv("YUGMA_ALLOW_INDEXING", "");
    expect(publicIndexingEnabled()).toBe(false);
  });

  it.each([
    ["VERCEL_ENV", "preview"],
    ["STAGING_INVITATION_PUBLISHING", "true"],
    ["CHECKOUT_STAGING_POLICIES", "true"],
    ["SITE_URL", "http://127.0.0.1:3204"],
  ])("disables indexing for %s=%s", (key, value) => {
    productionSettings();
    vi.stubEnv(key, value);
    expect(publicIndexingEnabled()).toBe(false);
  });

  it("rejects a non-origin SITE_URL and uses the deployment hostname for metadata", () => {
    vi.stubEnv("SITE_URL", "https://weddings.example.test/private");
    vi.stubEnv("VERCEL_URL", "day07-preview.example.test");
    expect(configuredSiteOrigin()).toBeNull();
    expect(siteMetadataBase().origin).toBe(
      "https://day07-preview.example.test",
    );
  });
});
