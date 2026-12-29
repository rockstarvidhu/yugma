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
  const privatePaths = [
    "/account",
    "/api/",
    "/auth/",
    "/cart",
    "/checkout",
    "/create/",
    "/demo/",
    "/dev/",
    "/favourites",

    "/personalize-preview",
    "/publish/",
    "/reset-password",
    "/measurement.html",
    "/sign-in",
    "/studio",
  ];
  return {
    rules: [
      {
        userAgent: ["WhatsApp", "facebookexternalhit"],
        allow: "/",
        disallow: [...privatePaths, "/i/*/photos/", "/i/*/music"],
      },
      {
        userAgent: "*",
        allow: "/",
        disallow: [...privatePaths, "/i/"],
      },
    ],
    sitemap: new URL("/sitemap.xml", origin).href,
  };
}
