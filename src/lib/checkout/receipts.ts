import "server-only";
import { after } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/auth/service";
import { supportMailbox } from "@/lib/customer-support";
import { getStorefrontCatalogue } from "@/lib/storefront-catalogue";
import { checkoutMode } from "./mode";

const receiptRow = z.object({
  order_id: z.uuid(),
  recipient: z.email(),
  template_key: z.string(),
  amount_paise: z.number().int().positive(),
  currency: z.literal("INR"),
  order_reference: z.string(),
  payment_reference: z.string(),
  verified_at: z.coerce.date(),
});

export function paymentReceiptConfig() {
  if (
    process.env.VERCEL_ENV === "production" &&
    (process.env.YUGMA_RECEIPT_FROM?.trim() !== "receipts@yugma.co.in" ||
      supportMailbox() !== "yugma.designs@gmail.com")
  )
    return null;
  const key = process.env.RESEND_API_KEY?.trim();
  const sender = process.env.YUGMA_RECEIPT_FROM?.trim();
  const jobSecret =
    process.env.CRON_SECRET?.trim() ||
    process.env.YUGMA_RECEIPT_JOB_SECRET?.trim();
  const support = supportMailbox();
  return key &&
    sender &&
    z.email().safeParse(sender).success &&
    jobSecret &&
    jobSecret.length >= 32 &&
    support
    ? { key, sender, jobSecret, support }
    : null;
}

const formatAmount = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});
const formatDate = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});

export async function sendNextPaymentReceipt(orderId?: string) {
  const config = paymentReceiptConfig();
  if (checkoutMode() !== "live" || !config) return false;
  const db = createServiceClient();
  const { data, error } = await db
    .rpc("claim_payment_receipt", { p_order_id: orderId ?? null })
    .maybeSingle();
  if (error) throw new Error("Could not claim a payment receipt");
  if (!data) return false;
  const receipt = receiptRow.parse(data);
  const template =
    getStorefrontCatalogue().find(
      ({ templateId }) => templateId === receipt.template_key,
    )?.name ?? "Digital wedding invitation";
  const { data: order, error: priceError } = await db
    .from("orders")
    .select("promo_original_paise")
    .eq("id", receipt.order_id)
    .single();
  if (priceError || !order) throw new Error("Could not read receipt pricing");
  const original = z
    .number()
    .int()
    .min(200)
    .nullish()
    .parse(order.promo_original_paise);
  const receiptText = [
    "YUGMA payment receipt",
    `Invitation: ${template}`,
    ...(original
      ? [
          `Original price: ${formatAmount.format(original / 100)}`,
          `Promo discount (50%): −${formatAmount.format((original - receipt.amount_paise) / 100)}`,
        ]
      : []),
    `Amount paid: ${formatAmount.format(receipt.amount_paise / 100)} (INR)`,
    `Verified on: ${formatDate.format(receipt.verified_at)} IST`,
    `Razorpay order reference: ${receipt.order_reference}`,
    `Razorpay payment reference: ${receipt.payment_reference}`,
  ].join("\n");

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.key}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `payment-receipt/${receipt.order_id}`,
    },
    body: JSON.stringify({
      from: `YUGMA <${config.sender}>`,
      to: [receipt.recipient],
      reply_to: config.support,
      subject: "YUGMA payment confirmed",
      text: `Thank you for your purchase. Your YUGMA payment is confirmed. You can review and publish your invitation in Studio.\n\n${receiptText}\n\nFor payment help, reply to this email or write to ${config.support}.`,
      attachments: [
        {
          filename: "YUGMA-payment-receipt.txt",
          content: Buffer.from(receiptText).toString("base64"),
        },
      ],
    }),
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok)
    throw new Error(`Receipt delivery request failed (${response.status})`);
  const { id } = z
    .object({ id: z.string().min(1) })
    .parse(await response.json());
  const result = await db.rpc("complete_payment_receipt", {
    p_order_id: receipt.order_id,
    p_provider_id: id,
  });
  if (result.error)
    throw new Error("Could not record payment receipt delivery");
  return true;
}

export function schedulePaymentReceipt(orderId: string) {
  if (checkoutMode() !== "live" || !paymentReceiptConfig()) return;
  after(async () => {
    try {
      await sendNextPaymentReceipt(orderId);
    } catch {
      console.error("YUGMA payment receipt is pending retry");
    }
  });
}
