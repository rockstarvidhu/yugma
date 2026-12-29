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

// Evaluate in the browser only. Sending raw CSP reports to a collector
// would expose private document URLs, including invitation links.
function reportPolicy(surface: "app" | "frame" | "analytics") {
  // A client-side transition to checkout retains the first document’s CSP.
  const checkout = surface === "app";
  const analytics = surface === "analytics";
  // Vercel injects its toolbar into Preview documents only.
  // https://vercel.com/docs/vercel-toolbar/managing-toolbar
  const toolbar =
    process.env.VERCEL_ENV === "preview" && surface === "app"
      ? " https://vercel.live"
      : "";
  const gateway = " https://checkout.razorpay.com https://api.razorpay.com";
  const collection =
    " https://www.google-analytics.com https://region1.google-analytics.com https://analytics.google.com";
  // Database, storage and Resend requests run on the server. A sign-in
  // form can redirect through the environment's Supabase project to Google.
  const auth =
    process.env.VERCEL_ENV === "production"
      ? "https://dmdmbypjaxbrmjtamogs.supabase.co"
      : "https://lwmctunvljdwpxlxmfdl.supabase.co";
  return {
    key: "Content-Security-Policy-Report-Only",
    value: [
      "default-src 'self'",
      "base-uri 'self'",
      "object-src 'none'",
      "frame-ancestors 'self'",
      "script-src 'self'" +
        (checkout
          ? " https://checkout.razorpay.com"
          : analytics
            ? " https://www.googletagmanager.com 'sha256-fJvaIHHaif2bhthKueXQ9JHDCPp4wrxh4YeyX9MGhmc='"
            : "") +
        toolbar,
      "script-src-attr 'none'",
      // Template positioning and Next image sizing use inline styles.
      "style-src 'self' 'unsafe-inline'" + toolbar,
      "font-src 'self' data:" +
        toolbar +
        (toolbar ? " https://assets.vercel.com" : ""),
      "img-src 'self' data: blob:" +
        (analytics ? collection : checkout ? " https://cdn.razorpay.com" : "") +
        toolbar +
        (toolbar ? " https://vercel.com" : ""),
      "media-src 'self' blob: data:",
      "frame-src 'self' https://www.google.com" +
        (checkout ? gateway : "") +
        toolbar,
      "connect-src 'self' blob:" +
        (analytics
          ? collection
          : checkout
            ? gateway + " https://lumberjack.razorpay.com"
            : "") +
        toolbar +
        (toolbar ? " wss://ws-us3.pusher.com" : ""),
      "worker-src 'self' blob:",
      "form-action 'self' " +
        auth +
        " https://accounts.google.com" +
        (checkout ? gateway : ""),
    ].join("; "),
  };
}

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
      {
        // Avoid attaching document policies to fonts, chunks and images.
        source: "/((?!_next/|.*\\.[^/]+$).*)",
        headers: [reportPolicy("app")],
      },
      { source: "/:path*.html", headers: [reportPolicy("frame")] },
      { source: "/measurement.html", headers: [reportPolicy("analytics")] },
      {
        source:
          "/:section(account|api|auth|cart|checkout|create|demo|dev|favourites|i|personalize-preview|publish|reset-password|sign-in|studio)/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noimageindex" },
        ],
      },
      {
        source: "/:path*.html",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/:section(auth|reset-password)/:path*",
        headers: [{ key: "Referrer-Policy", value: "no-referrer" }],
      },
    ];
  },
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
