import { timingSafeEqual } from "node:crypto";
import { checkoutMode } from "@/lib/checkout/mode";
import {
  paymentReceiptConfig,
  sendNextPaymentReceipt,
} from "@/lib/checkout/receipts";

export const runtime = "nodejs";

async function processReceipts(request: Request) {
  if (
    process.env.VERCEL_ENV === "production" &&
    process.env.YUGMA_RECEIPT_RETRIES !== "enabled"
  )
    return new Response(null, { status: 204 });
  const config = paymentReceiptConfig();
  if (checkoutMode() !== "live" || !config)
    return new Response(null, { status: 503 });

  const expected = Buffer.from(`Bearer ${config.jobSecret}`);
  const supplied = Buffer.from(request.headers.get("authorization") ?? "");
  if (
    supplied.length !== expected.length ||
    !timingSafeEqual(supplied, expected)
  )
    return new Response(null, { status: 401 });

  let sent = 0;
  try {
    while (sent < 3 && (await sendNextPaymentReceipt())) sent++;
    return Response.json(
      { sent },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    console.error("YUGMA payment receipt retry failed");
    return Response.json({ sent }, { status: 503 });
  }
}

// Vercel Cron uses GET. Keep POST for authenticated operator retries.
export const GET = processReceipts;
export const POST = processReceipts;
export function HEAD() {
  return new Response(null, { status: 405 });
}
