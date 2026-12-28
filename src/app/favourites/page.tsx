import type { Metadata } from "next";
import Link from "next/link";
import { AccountShell } from "@/components/account/AccountShell";
import { V4Card } from "@/components/storefront/V4Card";
import { catalogueItems } from "@/components/storefront/v4-catalogue";
import { requireAccountReader } from "@/lib/account/store";
import { readCheckoutPrices } from "@/lib/checkout/catalogue";
import { checkoutMode } from "@/lib/checkout/mode";
import { readDraftTemplateKeys } from "@/lib/drafts/eligibility";
import { readFavouriteTemplateKeys } from "@/lib/favourites";
import { getStorefrontCatalogue } from "@/lib/storefront-catalogue";

export const metadata: Metadata = {
  title: "Wishlist",
  description:
    "Return to your saved wedding invitation designs and compare your favourites.",
  robots: { index: false, follow: false },
};

export default async function FavouritesPage() {
  const { user } = await requireAccountReader("/favourites");
  const [saved, prices, drafts] = await Promise.all([
    readFavouriteTemplateKeys(user.id).catch(() => null),
    readCheckoutPrices().catch(() => ({})),
    readDraftTemplateKeys().catch(() => []),
  ]);
  const items = catalogueItems(
    getStorefrontCatalogue().filter(({ templateId }) =>
      saved?.includes(templateId),
    ),
    prices,
    drafts,
    { showLaunchPrices: true, test: checkoutMode() === "test" },
  );

  return (
    <AccountShell
      title="My wishlist"
      description="Save the invitations you’d like to come back to."
      current="/favourites"
    >
      {saved === null ? (
        <p role="alert">
          We couldn’t load your favourites. Try again in a moment.
        </p>
      ) : items.length ? (
        <ul className="yv4-catalogue-cards" role="list">
          {items.map((item, index) => (
            <li key={item.templateId}>
              <V4Card
                priority={index === 0}
                item={item}
                variant="wishlist"
                signedIn
                saved
                returnTo="/favourites"
              />
            </li>
          ))}
        </ul>
      ) : (
        <div className="yv4-empty">
          <p>Tap the heart on any template to save it here.</p>
          <Link href="/templates" className="yv4-button yv4-button--solid">
            Explore templates
          </Link>
        </div>
      )}
    </AccountShell>
  );
}
