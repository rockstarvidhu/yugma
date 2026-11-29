import type { MetadataRoute } from "next";
import {
  configuredSiteOrigin,
  publicIndexingEnabled,
} from "@/lib/site-metadata";
import { getStorefrontCatalogue } from "@/lib/storefront-catalogue";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = configuredSiteOrigin();
  if (!origin || !publicIndexingEnabled()) return [];
  return [
    "/",
    "/templates",
    "/support",
    ...getStorefrontCatalogue().map(
      ({ templateId }) => `/templates/${templateId}`,
    ),
  ].map((path) => ({ url: new URL(path, origin).href }));
}
