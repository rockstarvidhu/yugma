import "server-only";
import { createHash } from "node:crypto";
import { createHmac, timingSafeEqual } from "node:crypto";
import Razorpay from "razorpay";
import { z } from "zod";
import { customerAccountOrigin } from "@/lib/auth/customer-accounts";
import { livePolicyLinks, supportMailbox } from "@/lib/customer-support";
import { privateMediaConfigured } from "@/lib/media/storage";
import { checkoutMode, webhookMode } from "./mode";
import { paymentReceiptConfig } from "./receipts";

function razorpayConfig(mode: "test" | "live") {
  const {
    RAZORPAY_KEY_ID: keyId,
    RAZORPAY_KEY_SECRET: keySecret,
    NEXT_PUBLIC_RAZORPAY_KEY_ID: publicKeyId,
  } = process.env;
  if (
    !keyId ||
    !/^rzp_(test|live)_[A-Za-z0-9]+$/.test(keyId) ||
    !keyId.startsWith(`rzp_${mode}_`) ||
    keyId !== publicKeyId ||
    !keySecret
  ) {
    return null;
  }
  return { keyId, keySecret };
}

export function getRazorpayTestConfig() {
  return razorpayConfig("test");
}

// Server-only pilot restriction. A missing binding never opens general sales.
// Order creation uses the current confirmed identity from auth.getUser(), never request data.
function pilotAccount(id?: string, email?: string) {
  const binding = process.env.YUGMA_CHECKOUT_PILOT_SHA256;
  if (!id || !email || !binding || !/^[a-f0-9]{64}$/.test(binding))
    return false;
  return (
    createHash("sha256")
      .update("yugma-pilot-v1:" + id + ":" + email.toLowerCase())
      .digest("hex") === binding
  );
}

function liveBuyerAllowed(id?: string, email?: string) {
  if (process.env.VERCEL_ENV !== "production" || !id?.trim() || !email?.trim())
    return false;
  switch (process.env.YUGMA_CHECKOUT_ACCESS) {
    case "public":
      return true;
    case "pilot":
      return pilotAccount(id, email);
    default:
      return false;
  }
}
export function getCheckoutKey(id?: string, email?: string) {
  const mode = checkoutMode();
  if (!mode) return undefined;
  if (
    mode === "live" &&
    (process.env.YUGMA_ENABLE_LIVE_CHECKOUT !== "true" ||
      !liveBuyerAllowed(id, email) ||
      !customerAccountOrigin() ||
      !privateMediaConfigured() ||
      !supportMailbox() ||
      !Object.values(livePolicyLinks()).every(Boolean) ||
      !paymentReceiptConfig() ||
      !process.env.RAZORPAY_WEBHOOK_SECRET ||
      process.env.RAZORPAY_WEBHOOK_SECRET === process.env.RAZORPAY_KEY_SECRET)
  )
    return undefined;
  return razorpayConfig(mode)?.keyId;
}

export function getCheckoutGateway() {
  return gatewayFor(checkoutMode());
}
export function fetchWebhookPayment(id: string) {
  return gatewayFor(webhookMode()).fetchPayment(id);
}
function gatewayFor(mode: ReturnType<typeof checkoutMode>) {
  const config = mode && razorpayConfig(mode);
  if (!config) throw new Error("Razorpay is unavailable");
  const sdk = new Razorpay({
    key_id: config.keyId,
    key_secret: config.keySecret,
  });
  const local = process.env.RAZORPAY_TEST_LOCAL_ENDPOINT;
  const origin = local ? URL.parse(local) : new URL("https://api.razorpay.com");
  if (
    !origin ||
    (local &&
      (mode !== "test" ||
        config.keyId !== "rzp_test_Day06Fixture" ||
        origin.hostname !== "127.0.0.1" ||
        origin.protocol !== "http:" ||
        origin.origin !== local))
  )
    throw new Error("Invalid Razorpay Test Mode endpoint");

  const endpoint = origin;
  const authorization = Buffer.from(
    config.keyId + ":" + config.keySecret,
  ).toString("base64");
  async function request(path: string, body?: object): Promise<unknown> {
    const response = await fetch(new URL(path, endpoint), {
      method: body ? "POST" : "GET",
      headers: {
        Authorization: "Basic " + authorization,
        ...(body && { "Content-Type": "application/json" }),
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(4500),
    });
    if (!response.ok) {
      void response.body?.cancel().catch(() => undefined);
      throw new Error("Razorpay verification is unavailable");
    }
    return response.json();
  }
  const fixtureOrder = z.object({
    id: z.string(),
    amount: z.number(),
    currency: z.string(),
    receipt: z.string(),
  });
  const orders = local
    ? {
        create: async (body: {
          amount: number;
          currency: string;
          receipt: string;
          partial_payment: boolean;
        }) => fixtureOrder.parse(await request("/v1/orders", body)),
        all: async ({ receipt, count }: { receipt: string; count: number }) =>
          z
            .object({ items: fixtureOrder.array() })
            .parse(
              await request(
                "/v1/orders?" +
                  new URLSearchParams({ receipt, count: String(count) }),
              ),
            ),
      }
    : sdk.orders;
  return {
    orders,
    keySecret: config.keySecret,
    fetchPayment: (id: string) =>
      request("/v1/payments/" + encodeURIComponent(id)),
    fetchOrderPayments: (id: string) =>
      request("/v1/orders/" + encodeURIComponent(id) + "/payments"),
  };
}

export function matchesSignature(
  orderId: string,
  paymentId: string,
  signature: string,
  secret: string,
) {
  return matchesHmac(`${orderId}|${paymentId}`, signature, secret);
}

export function matchesHmac(
  body: string | Uint8Array,
  signature: string,
  secret: string,
) {
  if (signature.length !== 64 || !/^[0-9a-f]{64}$/i.test(signature))
    return false;
  const expected = createHmac("sha256", secret).update(body).digest();
  return timingSafeEqual(expected, Buffer.from(signature, "hex"));
}
