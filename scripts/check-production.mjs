// Keep deployment checks server-side. Report failed requirements without values.
const env = process.env;
function requireSetting(ok, name) {
  if (!ok) throw new Error("Production check failed for " + name);
}
if (env.VERCEL_ENV === "production" && env.YUGMA_PAYMENT_MODE === "live") {
  for (const [key, value] of Object.entries({
    SITE_URL: "https://www.yugma.co.in",
    SUPABASE_URL: "https://dmdmbypjaxbrmjtamogs.supabase.co",
    SUPABASE_PRIVATE_MEDIA_BUCKET: "yugma-production-photos",
    YUGMA_RECEIPT_FROM: "receipts@yugma.co.in",
    STOREFRONT_SUPPORT_EMAIL: "yugma.designs@gmail.com",
  }))
    requireSetting(env[key]?.trim() === value, key);
  requireSetting(
    env.STAGING_INVITATION_PUBLISHING !== "true" &&
      env.CHECKOUT_STAGING_POLICIES !== "true",
    "environment isolation",
  );
  requireSetting(
    env.SUPABASE_SECRET_KEY?.startsWith("sb_secret_") &&
      env.SUPABASE_PUBLISHABLE_KEY?.startsWith("sb_publishable_"),
    "database credentials",
  );
  requireSetting(
    env.CRON_SECRET?.trim().length >= 32 &&
      env.CRON_SECRET.trim() === env.CRON_SECRET,
    "scheduler authentication",
  );
  requireSetting(
    env.RESEND_API_KEY?.trim().startsWith("re_"),
    "receipt delivery",
  );
  requireSetting(
    env.RAZORPAY_KEY_ID === env.NEXT_PUBLIC_RAZORPAY_KEY_ID &&
      /^rzp_live_[A-Za-z0-9]+$/.test(env.RAZORPAY_KEY_ID) &&
      !!env.RAZORPAY_KEY_SECRET,
    "payment credentials",
  );
  requireSetting(
    env.RAZORPAY_WEBHOOK_SECRET?.length >= 32 &&
      env.RAZORPAY_KEY_SECRET !== env.RAZORPAY_WEBHOOK_SECRET,
    "webhook signing",
  );
  if (env.YUGMA_ENABLE_LIVE_CHECKOUT === "true") {
    requireSetting(env.YUGMA_CUSTOMER_SIGNUP === "true", "customer accounts");
    requireSetting(
      ["pilot", "public"].includes(env.YUGMA_CHECKOUT_ACCESS),
      "checkout audience",
    );
    requireSetting(
      URL.parse(env.YUGMA_LIVE_PRIVACY_URL)?.protocol === "https:",
      "privacy policy",
    );
  }
  // Opt in for a release only. No order creation, response data or payment details.
  if (env.YUGMA_VERIFY_RAZORPAY === "enabled") {
    const token = Buffer.from(
      env.RAZORPAY_KEY_ID + ":" + env.RAZORPAY_KEY_SECRET,
    ).toString("base64");
    const result = await fetch("https://api.razorpay.com/v1/orders?count=1", {
      headers: { Authorization: "Basic " + token },
      redirect: "error",
      signal: AbortSignal.timeout(12000),
    });
    await result.body?.cancel();
    requireSetting(result.status === 200, "Razorpay authentication");
    console.log("Razorpay read-only authentication passed");
  }
  console.log("Production configuration passed");
}
