import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    qualities: [75, 85],
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          // Keep the legacy redirect and direct invitation/editor links.
          source: "/demo/:slug((?!entre-nous$)[a-z0-9-]+)",
          destination: "/demo/:slug/devices",
          missing: [
            { type: "query", key: "view", value: "full" },
            { type: "query", key: "personalize", value: "1" },
          ],
        },
      ],
    };
  },
  /* config options here */
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
