import "server-only";
import { z } from "zod";
import type { getServerAuth } from "@/lib/auth/server";
import type { createServiceClient } from "@/lib/auth/service";
import { draftIdSchema } from "@/lib/drafts/contract";
import { isStorefrontTemplate } from "@/lib/storefront-catalogue";
import { CHECKOUT_CURRENCY, type CheckoutState } from "./contract";
import { checkoutMode, webhookMode } from "./mode";

type ScopedReader = {
  client: NonNullable<Awaited<ReturnType<typeof getServerAuth>>>;
  ownerId: string;
};
type ServiceClient = ReturnType<typeof createServiceClient>;

const draftForCheckoutSchema = z.object({
  locks_at: z.iso.datetime({ offset: true }).nullish(),
  template_id: draftIdSchema,
  template: z.object({
    registry_key: z.string(),
    draft_eligible: z.boolean(),
    status: z.string(),
    price_in_paise: z.number().int().positive().nullable(),
    currency: z.literal(CHECKOUT_CURRENCY),
  }),
});

export async function loadCheckoutDraft(
  { client, ownerId }: ScopedReader,
  draftId: string,
) {
  const { data, error } = await client
    .from("invitations")
    .select(
      "locks_at,template_id,template:templates!invitations_template_id_fkey(registry_key,draft_eligible,status,price_in_paise,currency)",
    )
    .eq("id", draftId)
    .eq("owner_id", ownerId)
    .eq("status", "draft")
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const draft = draftForCheckoutSchema.parse(data);
  if (
    (draft.template.registry_key !== "baptism" &&
      (draft.locks_at === null ||
        (draft.locks_at && Date.parse(draft.locks_at) <= Date.now()))) ||
    !isStorefrontTemplate(draft.template.registry_key) ||
    !draft.template.draft_eligible ||
    draft.template.status !== "active" ||
    draft.template.price_in_paise === null ||
    draft.template.price_in_paise < 100
  )
    return null;
  return {
    id: draftId,
    templateId: draft.template_id,
    amount: draft.template.price_in_paise,
    promoEligible:
      draft.template.price_in_paise >= 200 &&
      Date.now() < Date.parse("2027-02-01T00:00:00+05:30"),
    currency: draft.template.currency,
  };
}

const orderColumns =
  "id,gateway_order_id,gateway_payment_id,amount_paise,promo_original_paise,currency,status,test_entitlement";
const states = {
  test_created: "pending",
  test_failed: "failed",
  test_processing: "processing",
  test_verified: "verified",
} as const satisfies Record<string, CheckoutState>;

const orderStatus = z.enum(Object.keys(states) as (keyof typeof states)[]);
const testOrderSchema = z.object({
  id: draftIdSchema,
  gateway_order_id: z.string().regex(/^order_[A-Za-z0-9]+$/),
  gateway_payment_id: z.string().nullable(),
  amount_paise: z.number().int().min(100),
  currency: z.literal(CHECKOUT_CURRENCY),
  promo_original_paise: z.number().int().min(200).nullish(),
  status: orderStatus,
  test_entitlement: z
    .enum(["unconfirmed", "active", "suspended", "revoked"])
    .nullable(),
});

export function checkoutState(
  order: z.output<typeof testOrderSchema> | null,
): CheckoutState {
  if (!order) return "ready";
  if (order.test_entitlement === "revoked") return "revoked";
  if (
    order.test_entitlement === "suspended" ||
    (order.status === "test_verified" && order.test_entitlement !== "active")
  )
    return "suspended";
  return states[order.status];
}

export type TestOrder = z.output<typeof testOrderSchema>;

export type TestPaymentEvidence = {
  id: string;
  order_id: string | null;
  amount: number;
  currency: string;
  status:
    | "authorized"
    | "captured"
    | "failed"
    | "ignored"
    | "suspended"
    | "revoked"
    | "pending_review";
};

const reconciledOrder = z.object({
  paymentId: z.string().nullable(),
  state: z.enum([
    "pending",
    "failed",
    "processing",
    "verified",
    "suspended",
    "revoked",
  ]),
});

export async function reconcileTestAttempts(
  db: ServiceClient,
  order: TestOrder,
  ownerId: string,
  attempts: TestPaymentEvidence[],
  checkedAt: string,
) {
  if (!attempts.length)
    return { state: checkoutState(order), paymentId: order.gateway_payment_id };
  const { data, error } = await db.rpc("reconcile_razorpay_test_attempts", {
    p_owner_id: ownerId,
    p_order_id: order.gateway_order_id,
    p_attempts: attempts,
    p_checked_at: checkedAt,
  });
  if (error) throw error;
  return reconciledOrder.parse(data);
}

// A reservation fixes the price before Razorpay assigns an order ID.
// Keep it out of payment verification and entitlement lookups.
const reservedPrice = testOrderSchema
  .pick({ amount_paise: true, promo_original_paise: true, currency: true })
  .extend({
    status: z.literal("test_reserving"),
    gateway_order_id: z.null(),
  });

export async function checkoutSummary(
  db: ServiceClient,
  ownerId: string,
  draftId: string,
) {
  const mode = checkoutMode();
  if (!mode || !ownerId) throw new Error("Checkout unavailable");
  const { data, error } = await db
    .from("orders")
    .select(orderColumns)
    .eq("payment_mode", mode)
    .eq("owner_id", ownerId)
    .eq("invitation_id", draftId)
    .in("status", [...orderStatus.options, "test_reserving"])
    .maybeSingle();
  if (error) throw error;
  if (data?.status === "test_reserving") {
    return { order: null, reservation: reservedPrice.parse(data) };
  }
  return {
    order: data ? testOrderSchema.parse(data) : null,
    reservation: null,
  };
}

export async function findTestOrder(
  db: ServiceClient,
  ownerId: string | null,
  match: { draftId: string } | { gatewayOrderId: string },
) {
  const mode = ownerId === null ? webhookMode() : checkoutMode();
  if (!mode || (ownerId === null && "draftId" in match)) return null;
  const query = db
    .from("orders")
    .select(orderColumns)
    .eq("payment_mode", mode)
    .in("status", orderStatus.options);
  if (ownerId !== null) query.eq("owner_id", ownerId);
  const { data, error } = await (
    "draftId" in match
      ? query.eq("invitation_id", match.draftId)
      : query.eq("gateway_order_id", match.gatewayOrderId)
  ).maybeSingle();
  if (error) throw error;
  return data ? testOrderSchema.parse(data) : null;
}

export async function listCartOrders(
  db: ServiceClient,
  ownerId: string,
  draftIds: string[],
) {
  const mode = checkoutMode();
  if (!mode || !draftIds.length) return [];
  const { data, error } = await db
    .from("orders")
    .select("invitation_id,amount_paise,status,test_entitlement")
    .eq("owner_id", ownerId)
    .eq("payment_mode", mode)
    .in("invitation_id", draftIds)
    .in("status", orderStatus.options);
  if (error) throw error;
  return z
    .array(
      z.object({
        invitation_id: draftIdSchema,
        amount_paise: z.number().int().min(100),
        status: orderStatus,
        test_entitlement: testOrderSchema.shape.test_entitlement,
      }),
    )
    .parse(data);
}

export async function recordedWebhook(
  db: ServiceClient,
  eventId: string,
  digest: string,
) {
  const { data, error } = await db
    .from("payment_events")
    .select("outcome")
    .or("gateway_event_id.eq." + eventId + ",request_sha256.eq." + digest)
    .not("processed_at", "is", null)
    .limit(2);
  if (error) throw error;
  return z
    .array(z.object({ outcome: z.string().nullable() }))
    .parse(data)
    .some(({ outcome }) => outcome !== "legacy_unbound");
}

export async function claimTestReconciliation(
  db: ServiceClient,
  ownerId: string,
  orderId: string,
) {
  const { data, error } = await db.rpc("claim_razorpay_test_reconciliation", {
    p_owner_id: ownerId,
    p_id: orderId,
  });
  if (error) throw error;
  return z.boolean().parse(data);
}

export async function authorizeTestCheckout(
  db: ServiceClient,
  ownerId: string,
  orderId: string,
  paymentId: string | null,
) {
  const { data, error } = await db.rpc("authorize_razorpay_test_checkout", {
    p_owner_id: ownerId,
    p_id: orderId,
    p_expected_payment_id: paymentId,
  });
  if (error) throw error;
  return z.boolean().parse(data);
}

export const reservationSchema = z.object({
  id: draftIdSchema,
  amount_paise: z.number().int().min(100),
  currency: z.literal(CHECKOUT_CURRENCY),
  reservation_token: draftIdSchema,
  recovering: z.boolean(),
});

export async function reserveTestOrder(
  db: ServiceClient,
  ownerId: string,
  draftId: string,
) {
  const mode = checkoutMode();
  if (!mode) return null;
  const { data, error } = await db
    .rpc("reserve_razorpay_order", {
      p_owner_id: ownerId,
      p_invitation_id: draftId,
      p_mode: mode,
    })
    .maybeSingle();
  if (error) throw error;
  return data ? reservationSchema.parse(data) : null;
}

export async function attachGatewayTestOrder(
  db: ServiceClient,
  ownerId: string,
  reservation: z.output<typeof reservationSchema>,
  gatewayOrderId: string,
) {
  const mode = checkoutMode();
  if (!mode) return null;
  const { data, error } = await db
    .from("orders")
    .update({
      gateway_order_id: gatewayOrderId,
      status: "test_created",
      reservation_token: null,
      reservation_expires_at: null,
    })
    .eq("id", reservation.id)
    .eq("payment_mode", mode)
    .eq("owner_id", ownerId)
    .eq("status", "test_reserving")
    .eq("reservation_token", reservation.reservation_token)
    .select(orderColumns)
    .maybeSingle();
  if (error) throw error;
  return data ? testOrderSchema.parse(data) : null;
}

export async function recordTestPayment(
  db: ServiceClient,
  payment: TestPaymentEvidence,
  source: { ownerId: string } | { eventId: string; digest: string },
  checkedAt?: string,
) {
  const { data, error } = await db.rpc("record_razorpay_test_payment", {
    p_order_id: payment.order_id,
    p_payment_id: payment.id,
    p_amount: payment.amount,
    p_currency: payment.currency,
    p_status: payment.status,
    p_owner_id: "ownerId" in source ? source.ownerId : null,
    p_event_id: "eventId" in source ? source.eventId : null,
    p_request_sha256: "digest" in source ? source.digest : null,
    p_checked_at: checkedAt ?? null,
  });
  if (error) throw error;
  return z
    .enum([
      "failed",
      "processing",
      "verified",
      "ignored",
      "duplicate",
      "suspended",
      "revoked",
      "awaiting_verification",
      "retry",
    ])
    .parse(data);
}
