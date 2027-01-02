import "server-only";
import { cache } from "react";
import { z } from "zod";
import {
  getServerAuth,
  getStudioUser,
  requireStudioUser,
} from "@/lib/auth/server";
import { canCreatePrivateDraft, createServiceClient } from "@/lib/auth/service";
import { draftIdSchema } from "@/lib/drafts/contract";

import { getCheckoutKey } from "@/lib/checkout/gateway";
import { checkoutMode } from "@/lib/checkout/mode";

import { readFavouriteTemplateKeys } from "@/lib/favourites";
import {
  getStorefrontCatalogue,
  isStorefrontTemplate,
} from "@/lib/storefront-catalogue";
import { accountInitials, type AccountHeaderData } from "./model";

type Reader = {
  client: NonNullable<Awaited<ReturnType<typeof getServerAuth>>>;
  ownerId: string;
};

export async function listDismissedCartIds(
  { client, ownerId }: Reader,
  ids: string[],
) {
  const { data, error } = await client
    .from("invitation_cart_dismissals")
    .select("invitation_id")
    .eq("owner_id", ownerId)
    .in("invitation_id", ids);
  if (error) throw error;
  return z
    .array(z.object({ invitation_id: draftIdSchema }))
    .parse(data)
    .map(({ invitation_id }) => invitation_id);
}

export const readAccountHeader = cache(
  async (): Promise<AccountHeaderData | undefined> => {
    const user = await getStudioUser().catch(() => null);
    if (!user) return undefined;
    const client = await getServerAuth().catch(() => null);
    const profileRequest = client
      ? client.auth
          .getUser()
          .then(({ data }) => data.user)
          .catch(() => null)
      : null;
    const mode = checkoutMode();
    const [profile, wishlist, cart] = await Promise.all([
      profileRequest,
      readFavouriteTemplateKeys(user.id).catch(() => null),
      client && mode
        ? client
            .rpc("account_cart_count", {
              p_mode: mode,
              p_open: Boolean(
                getCheckoutKey(user.id, user.email) &&
                (mode === "live" ||
                  process.env.CHECKOUT_STAGING_POLICIES === "true"),
              ),
              p_templates: getStorefrontCatalogue().map(
                ({ templateId }) => templateId,
              ),
            })
            .then(
              ({ data, error }) =>
                !error && typeof data === "number" ? data : undefined,
              () => undefined,
            )
        : undefined,
    ]);
    const updatedName = profile?.user_metadata?.full_name;
    const name =
      (typeof updatedName === "string" && updatedName.trim().slice(0, 100)) ||
      user.name ||
      user.email?.split("@")[0] ||
      "YUGMA account";
    return {
      name,
      email: user.email,
      initials: accountInitials(name),
      wishlist: wishlist?.filter(isStorefrontTemplate) ?? [],
      cartCount: cart,
      collectionsAvailable: wishlist !== null,
    };
  },
);

export async function requireAccountReader(next: string) {
  const user = await requireStudioUser(next);
  const client = await getServerAuth();
  if (!client) throw new Error("Account unavailable");
  // Start the shell alongside page queries. AccountShell awaits the same
  // request-scoped promise before rendering the complete navigation.
  void readAccountHeader().catch(() => undefined);
  return { user, client, ownerId: user.id };
}

const orderHistory = z.object({
  promo_original_paise: z.number().int().min(200).nullish(),
  id: draftIdSchema,
  invitation_id: draftIdSchema,
  amount_paise: z.number().int().positive(),
  currency: z.literal("INR"),
  status: z.string(),
  test_entitlement: z.string().nullable(),
  payment_mode: z.enum(["test", "live"]),
  gateway_order_id: z.string().nullable(),
  created_at: z.iso.datetime({ offset: true }),
  verified_at: z.iso.datetime({ offset: true }).nullable(),
  template_id: draftIdSchema,
});

export async function listOwnedOrders({ client, ownerId }: Reader, page = 1) {
  const start = (page - 1) * 20;
  if (!canCreatePrivateDraft()) throw new Error("Orders are unavailable");
  const history = createServiceClient()
    .from("orders")
    .select(
      "id,invitation_id,amount_paise,promo_original_paise,currency,status,test_entitlement,payment_mode,gateway_order_id,created_at,verified_at,template_id",
    )
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(start, start + 20);
  // The small public name index is independent of the order page. Keep it
  // under the customer's RLS and never cache the payment history.
  const [result, catalogue] = await Promise.all([
    history,
    client.from("templates").select("id,registry_key", { count: "exact" }),
  ]);
  if (result.error) throw result.error;
  const orders = orderHistory.array().parse(result.data);
  const templateIds = [
    ...new Set(orders.slice(0, 20).map((order) => order.template_id)),
  ];
  // Keep the targeted query if the catalogue ever exceeds the API row limit.
  const templates = !templateIds.length
    ? null
    : !catalogue.error &&
        catalogue.count != null &&
        catalogue.count === catalogue.data?.length
      ? catalogue
      : await client
          .from("templates")
          .select("id,registry_key")
          .in("id", templateIds);
  if (templates?.error) throw templates.error;
  const keys = new Map(
    (templates?.data ?? []).map((row) => [row.id, row.registry_key as string]),
  );
  return {
    orders: orders
      .slice(0, 20)
      .map((order) => ({ ...order, templateKey: keys.get(order.template_id) })),
    hasMore: orders.length > 20,
    paymentMode: checkoutMode(),
  };
}

export function orderDisplayStatus(order: {
  status: string;
  test_entitlement: string | null;
}) {
  if (order.test_entitlement === "revoked" || order.status === "refunded")
    return "Refunded or revoked";
  if (
    order.test_entitlement === "suspended" ||
    (order.status === "test_verified" && order.test_entitlement !== "active")
  )
    return "On hold";
  if (order.status === "captured" || order.status === "test_verified")
    return "Paid";
  if (order.status === "failed" || order.status === "test_failed")
    return "Payment failed";
  if (order.status === "cancelled") return "Cancelled";
  return "Payment pending";
}
