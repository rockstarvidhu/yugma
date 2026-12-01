import { razorpayWebhook } from "@/lib/checkout/http";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const response = await razorpayWebhook(request);
  if (response.status >= 500) {
    console.warn("razorpay_webhook_retry", { status: response.status });
  }
  return response;
}
