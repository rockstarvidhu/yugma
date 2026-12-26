import type { NextConfig } from "next";

// Sensitive Vercel values are write-only outside the production build.
// A public key ID must never contain the API secret.
if (process.env.VERCEL_ENV === "production") {
  const id = process.env.RAZORPAY_KEY_ID;
  const publicId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (id || publicId || secret || process.env.YUGMA_PAYMENT_MODE === "live") {
    if (
      !id ||
      !/^rzp_live_[A-Za-z0-9]+$/.test(id) ||
      publicId !== id ||
      !secret?.trim() ||
      secret !== secret.trim() ||
      secret === id ||
      secret === process.env.RAZORPAY_WEBHOOK_SECRET
    ) {
      throw new Error("Invalid production Razorpay configuration");
    }
    console.info(
      "Production Razorpay IDs match and a separate API secret is configured.",
    );
  }
}

const nextConfig: NextConfig = {
  images: {
    qualities: [75, 85],
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          // Keep dedicated invitation demos and direct editor links.
          source: "/demo/:slug((?!entre-nous$|encore$)[a-z0-9-]+)",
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
