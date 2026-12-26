import { scheduledJob } from "@/lib/scheduled-job";
import {
  paymentReceiptConfig,
  sendNextPaymentReceipt,
} from "@/lib/checkout/receipts";

export const runtime = "nodejs";

async function processReceipts(request: Request) {
  return scheduledJob(
    "payment-receipts",
    request,
    process.env.YUGMA_RECEIPT_RETRIES === "enabled",
    async () => {
      if (!paymentReceiptConfig()) return new Response(null, { status: 503 });
      let sent = 0;
      try {
        while (sent < 3 && (await sendNextPaymentReceipt())) sent++;
        return Response.json(
          { sent },
          { headers: { "Cache-Control": "private, no-store" } },
        );
      } catch {
        return Response.json({ sent }, { status: 503 });
      }
    },
  );
}

// Vercel Cron uses GET. Keep POST for authenticated operator retries.
export const GET = processReceipts;
export const POST = processReceipts;
export function HEAD() {
  return new Response(null, { status: 405 });
}
