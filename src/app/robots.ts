import type { MetadataRoute } from "next";
import {
  configuredSiteOrigin,
  publicIndexingEnabled,
} from "@/lib/site-metadata";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const origin = configuredSiteOrigin();
  if (!origin || !publicIndexingEnabled())
    return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/auth/",
        "/checkout",
        "/create/",
        "/demo/",
        "/dev/",
        "/i/",
        "/publish/",
        "/sign-in",
        "/studio",
      ],
    },
    sitemap: new URL("/sitemap.xml", origin).href,
  };
}
