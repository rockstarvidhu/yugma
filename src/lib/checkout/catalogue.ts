import "server-only";
import { getServerAuth } from "@/lib/auth/server";
import { canCreatePrivateDraft } from "@/lib/auth/service";
import { getCheckoutKey } from "./gateway";
import { checkoutMode } from "./mode";
import { getStorefrontCatalogue } from "@/lib/storefront-catalogue";
export async function readCheckoutPrices() {
  if (
    (checkoutMode() === "test" &&
      process.env.CHECKOUT_STAGING_POLICIES !== "true") ||
    !canCreatePrivateDraft() ||
    !getCheckoutKey()
  )
    return {};
  const client = await getServerAuth();
  if (!client) return {};
  const { data } = await client
    .from("templates")
    .select("registry_key,price_in_paise")
    .in(
      "registry_key",
      getStorefrontCatalogue().map(({ templateId }) => templateId),
    )
    .eq("status", "active")
    .eq("draft_eligible", true)
    .eq("currency", "INR")
    .gte("price_in_paise", 100);
  return Object.fromEntries(
    (data ?? []).map((row) => [row.registry_key, Number(row.price_in_paise)]),
  );
}
