import { guides } from "@/lib/wedding-guides";
import { checkoutMode } from "@/lib/checkout/mode";
import { livePolicyLinks } from "@/lib/customer-support";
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
  const live = checkoutMode() === "live";
  const policyPaths = Object.entries(livePolicyLinks()).flatMap(
    ([key, target]) => {
      const path = "/policies/" + key;
      return !live || target === path || target === new URL(path, origin).href
        ? [path]
        : [];
    },
  );
  const modified = new Map(
    guides.map((g) => ["/guides/" + g.slug, g.modified]),
  );
  return [
    "/",
    "/templates",
    "/support",
    ...guides.map((g) => "/guides/" + g.slug),
    ...policyPaths,
    ...getStorefrontCatalogue().map(
      ({ templateId }) => `/templates/${templateId}`,
    ),
  ].map((path) => ({
    url: new URL(path, origin).href,
    lastModified: modified.get(path),
  }));
}
