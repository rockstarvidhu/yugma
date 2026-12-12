import "server-only";
import { cache } from "react";
import { z } from "zod";
import { getServerAuth, getStudioUser, requireStudioUser } from "@/lib/auth/server";
import { canCreatePrivateDraft } from "@/lib/auth/service";
import { draftIdSchema } from "@/lib/drafts/contract";
import { loadDraft } from "@/lib/drafts/store";
import { checkoutMode } from "@/lib/checkout/mode";
import { checkoutState, findTestOrder, loadNoorCheckoutDraft } from "@/lib/checkout/store";
import { createServiceClient } from "@/lib/auth/service";
import { getCheckoutKey } from "@/lib/checkout/gateway";
import { accountInitials } from "./model";

type Reader = { client: NonNullable<Awaited<ReturnType<typeof getServerAuth>>>; ownerId: string };

export async function listWishlist({ client, ownerId }: Reader) {
  const { data, error } = await client.from("invitation_wishlist")
    .select("template_key").eq("owner_id", ownerId).order("created_at", { ascending: false }).limit(100);
  if (error) throw error;
  return z.array(z.object({ template_key: z.string() })).parse(data).map(({ template_key }) => template_key);
}

export async function listCartIds({client, ownerId}: Reader) {
  const {data, error} = await client.from("invitation_cart").select("invitation_id")
    .eq("owner_id", ownerId).order("created_at", {ascending: false}).limit(50);
  if (error) throw error;
  return z.array(z.object({invitation_id: draftIdSchema})).parse(data).map(({invitation_id})=>invitation_id);
}

export async function getCartDraft(reader: Reader, id: string) {
  const draft = await loadDraft(reader, id);
  if (!draft) return null;
  const payment = canCreatePrivateDraft()
    ? await findTestOrder(createServiceClient(), reader.ownerId, {draftId: id})
    : null;
  if (payment && ["verified", "revoked", "suspended"].includes(checkoutState(payment))) return null;
  const eligible = await loadNoorCheckoutDraft(reader, id);
  return {draft, amount: payment?.amount_paise ?? eligible?.amount,
    canCheckout: Boolean(payment || (eligible && getCheckoutKey()))};
}

export const readAccountHeader = cache(async () => {
  const user = await getStudioUser().catch(() => null);
  if (!user) return undefined;
  const client = await getServerAuth();
  if (!client) return undefined;
  const reader = {client, ownerId: user.id};
  const name = user.name || user.email?.split("@")[0] || "YUGMA account";
  const { count } = await client.from("invitation_cart").select("invitation_id", {count:"exact",head:true})
    .eq("owner_id",user.id);
  const wishlist = await listWishlist(reader).catch(() => null);
  return {name, email:user.email, initials:accountInitials(name), wishlist:wishlist ?? [],
    cartCount:count ?? undefined, collectionsAvailable: wishlist !== null && canCreatePrivateDraft()};
});

export async function requireAccountReader(next: string) {
  const user = await requireStudioUser(next);
  const client = await getServerAuth();
  if (!client) throw new Error("Account unavailable");
  return {user, client, ownerId: user.id};
}

const orderHistory = z.object({
  id: draftIdSchema,
  invitation_id: draftIdSchema,
  amount_paise: z.number().int().positive(),
  currency: z.literal("INR"),
  status: z.string(),
  test_entitlement: z.string().nullable(),
  payment_mode: z.enum(["test", "live"]),
  gateway_order_id: z.string().nullable(),
  created_at: z.iso.datetime({offset:true}),
  verified_at: z.iso.datetime({offset:true}).nullable(),
  template: z.object({registry_key: z.string()}),
});

export async function listOwnedOrders({ client, ownerId }: Reader, page = 1) {
  const start = (page - 1) * 20;
  const { data, error } = await client.from("orders")
    .select("id,invitation_id,amount_paise,currency,status,test_entitlement,payment_mode,gateway_order_id,created_at,verified_at,template:templates!orders_template_id_fkey(registry_key)")
    .eq("owner_id", ownerId).order("created_at", {ascending:false}).order("id",{ascending:false}).range(start, start + 20);
  if (error) throw error;
  const orders = orderHistory.array().parse(data);
  return { orders:orders.slice(0,20), hasMore:orders.length>20, paymentMode:checkoutMode() };
}

export function orderDisplayStatus(order: {status:string; test_entitlement:string|null}) {
  if (order.test_entitlement === "revoked" || order.status === "refunded") return "Refunded or revoked";
  if (order.test_entitlement === "suspended" || (order.status === "test_verified" && order.test_entitlement !== "active")) return "On hold";
  if (order.status === "captured" || order.status === "test_verified") return "Paid";
  if (order.status === "failed" || order.status === "test_failed") return "Payment failed";
  if (order.status === "cancelled") return "Cancelled";
  return "Payment pending";
}
