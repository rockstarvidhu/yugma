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
        "/account",
        "/api/",
        "/auth/",
        "/cart",
        "/checkout",
        "/create/",
        "/demo/",
        "/dev/",
        "/favourites",
        "/i/",
        "/personalize-preview",
        "/publish/",
        "/reset-password",
        "/measurement.html",
        "/sign-in",
        "/studio",
      ],
    },
    sitemap: new URL("/sitemap.xml", origin).href,
  };
}
