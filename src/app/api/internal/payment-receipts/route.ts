import { timingSafeEqual } from "node:crypto";
import { checkoutMode } from "@/lib/checkout/mode";
import {
  paymentReceiptConfig,
  sendNextPaymentReceipt,
} from "@/lib/checkout/receipts";

export const runtime = "nodejs";

export async function POST(request: Request) {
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
    return Response.json({ sent });
  } catch {
    console.error("YUGMA payment receipt retry failed");
    return Response.json({ sent }, { status: 503 });
  }
}
