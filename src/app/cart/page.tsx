import type { Metadata } from "next";
import Link from "next/link";
import { StorefrontAccountPage } from "@/components/storefront/StorefrontAccountPage";
import { TemplateCover } from "@/components/storefront/TemplateCover";
import { formatListingPrice } from "@/components/storefront/v4-catalogue";
import { getServerAuth, requireStudioUser } from "@/lib/auth/server";
import { canCreatePrivateDraft, createServiceClient } from "@/lib/auth/service";
import { readCheckoutPrices } from "@/lib/checkout/catalogue";
import { listCartOrders } from "@/lib/checkout/store";
import { draftIdSchema } from "@/lib/drafts/contract";
import { listDrafts } from "@/lib/drafts/store";
import { getStorefrontCatalogue } from "@/lib/storefront-catalogue";

export const metadata: Metadata = {
  title: "Cart",
  robots: { index: false, follow: false },
};

export default async function CartPage({ searchParams }: PageProps<"/cart">) {
  const user = await requireStudioUser("/cart");
  const cursor = draftIdSchema.safeParse((await searchParams).after);
  const client = await getServerAuth();
  const [page, prices] = await Promise.all([
    client &&
      listDrafts(
        { client, ownerId: user.id },
        cursor.success ? cursor.data : null,
      ).catch(() => null),
    readCheckoutPrices().catch((): Record<string, number | undefined> => ({})),
  ]);
  const listings = new Map(
    getStorefrontCatalogue().map((item) => [item.templateId, item]),
  );
  const orders =
    page && canCreatePrivateDraft()
      ? await listCartOrders(
          createServiceClient(),
          user.id,
          page.drafts.map(({ id }) => id),
        ).catch(() => null)
      : [];
  const byDraft = new Map(orders?.map((order) => [order.invitation_id, order]));
  const items =
    page?.drafts.flatMap((draft) => {
      const design = listings.get(draft.templateKey);
      const order = byDraft.get(draft.id);
      return design && order?.status !== "test_verified"
        ? [{ draft, design, order }]
        : [];
    }) ?? [];

  return (
    <StorefrontAccountPage title="Cart" current="Cart">
      {!page || orders === null ? (
        <p role="alert">We couldn’t load your cart. Try again in a moment.</p>
      ) : (
        <>
          {items.length ? (
            <ul className="yv4-cart-list" role="list">
              {items.map(({ draft, design, order }) => {
                const amount = order?.amount_paise ?? prices[draft.templateKey];
                const names = [
                  draft.data.couple?.partnerOne,
                  draft.data.couple?.partnerTwo,
                ]
                  .filter(Boolean)
                  .join(" & ");
                return (
                  <li
                    className="yv4-account-panel yv4-cart-item"
                    key={draft.id}
                  >
                    <TemplateCover
                      id={design.templateId}
                      preview={design.preview}
                      sizes="84px"
                    />
                    <div>
                      <h2>{design.name}</h2>
                      {names && <p>{names}</p>}
                      {amount !== undefined && (
                        <p className="yv4-price">
                          {formatListingPrice(amount)}
                        </p>
                      )}
                    </div>
                    <Link
                      className="yv4-button yv4-button--solid"
                      href={
                        amount === undefined
                          ? "/studio/" + draft.id
                          : "/checkout/" + draft.id
                      }
                      prefetch={false}
                    >
                      {amount === undefined
                        ? "Edit invitation"
                        : "Continue to checkout"}
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="yv4-empty">
              <p>
                {cursor.success
                  ? "There are no unpaid invitations on this page."
                  : "Create a draft to get started. Unpaid invitations will appear here."}
              </p>
              <Link href="/templates" className="yv4-button yv4-button--solid">
                Explore templates
              </Link>
            </div>
          )}
          {(cursor.success || page.nextCursor) && (
            <nav className="yv4-cart-pages" aria-label="Cart pages">
              {cursor.success && <Link href="/cart">First page</Link>}
              {page.nextCursor && (
                <Link href={"/cart?after=" + page.nextCursor} prefetch={false}>
                  More invitations
                </Link>
              )}
            </nav>
          )}
        </>
      )}
    </StorefrontAccountPage>
  );
}
