// Evaluate in the browser only. Sending raw CSP reports to a collector
// would expose private document URLs, including invitation links.
export function reportPolicy(
  surface: "app" | "frame" | "analytics",
  nonce?: string,
) {
  // A client-side transition to checkout retains the first document’s CSP.
  const checkout = surface === "app";
  const analytics = surface === "analytics";
  // Vercel injects its toolbar into Preview documents only.
  // https://vercel.com/docs/vercel-toolbar/managing-toolbar
  const toolbar =
    process.env.VERCEL_ENV === "preview" && surface === "app"
      ? " https://vercel.live"
      : "";
  // The homepage arrival script runs before hydration. Its bytes are tested.
  const arrival = " 'sha256-ictFXvJ1P8EatU3ilKWnKGEaoWMZiCsC9H5JdpaGBt8='";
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
        (nonce ? " 'nonce-" + nonce + "'" : "") +
        (checkout
          ? " https://checkout.razorpay.com" + arrival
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
