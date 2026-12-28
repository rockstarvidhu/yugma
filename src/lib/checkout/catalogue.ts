import "server-only";
import { getServerAuth, getStudioUser } from "@/lib/auth/server";
import { canCreatePrivateDraft } from "@/lib/auth/service";
import { getCheckoutKey } from "./gateway";
import { checkoutMode } from "./mode";
import { readEligibleListings } from "@/lib/eligible-listings";
export async function readCheckoutPrices() {
  const mode = checkoutMode();
  if (
    !mode ||
    (mode === "live" && process.env.YUGMA_ENABLE_LIVE_CHECKOUT !== "true")
  )
    return {};
  const user = mode === "live" ? await getStudioUser() : null;
  if (
    (mode === "test" && process.env.CHECKOUT_STAGING_POLICIES !== "true") ||
    !canCreatePrivateDraft() ||
    !getCheckoutKey(user?.id, user?.email)
  )
    return {};
  const client = await getServerAuth();
  if (!client) return {};
  const listings = await readEligibleListings(client);
  return Object.fromEntries(
    listings
      .filter(
        (row) =>
          row.status === "active" &&
          row.currency === "INR" &&
          Number(row.price_in_paise) >= 100,
      )
      .map((row) => [row.registry_key, Number(row.price_in_paise)]),
  );
}
