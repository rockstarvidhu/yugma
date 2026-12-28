import "server-only";
import { cache } from "react";
import type { getServerAuth } from "@/lib/auth/server";
import { getStorefrontCatalogue } from "@/lib/storefront-catalogue";

// Only presentation data, shared by price and eligibility readers within this
// render. Checkout always performs its own current price and permission checks.
export const readEligibleListings = cache(
  async (client: NonNullable<Awaited<ReturnType<typeof getServerAuth>>>) => {
    const { data, error } = await client
      .from("templates")
      .select("registry_key,status,currency,price_in_paise")
      .in(
        "registry_key",
        getStorefrontCatalogue().map(({ templateId }) => templateId),
      )
      .eq("draft_eligible", true);
    if (error) throw error;
    return data ?? [];
  },
);
