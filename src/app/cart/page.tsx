import type { Metadata } from "next";
import Link from "next/link";
import { AccountShell } from "@/components/account/AccountShell";
import { CartButton } from "@/components/account/CartButton";
import { InvitationSummary } from "@/components/account/InvitationSummary";
import { formatListingPrice } from "@/components/storefront/v4-catalogue";
import {
  listDismissedCartIds,
  orderDisplayStatus,
  requireAccountReader,
} from "@/lib/account/store";
import { canCreatePrivateDraft, createServiceClient } from "@/lib/auth/service";
import { readCheckoutPrices } from "@/lib/checkout/catalogue";
import { listCartOrders } from "@/lib/checkout/store";
import { draftIdSchema } from "@/lib/drafts/contract";
import { listCartDrafts, listDrafts } from "@/lib/drafts/store";
import { invitationSchema } from "@/lib/invitation-schema";
import { isStorefrontTemplate } from "@/lib/storefront-catalogue";

export const metadata: Metadata = {
  title: "My cart",
  description: "Review your invitations before continuing to checkout.",
  robots: { index: false, follow: false },
};
export default async function CartPage({ searchParams }: PageProps<"/cart">) {
  const reader = await requireAccountReader("/cart");
  const cursor = draftIdSchema.safeParse((await searchParams).after);
  const after = cursor.success ? cursor.data : null;
  const drafts = listCartDrafts(reader, after)
    .catch(async (error) => {
      // Older PostgREST schema caches may not expose the composite relation yet.
      if (error?.code !== "PGRST200" && error?.code !== "PGRST201") throw error;
      const page = await listDrafts(reader, after);
      if (!page.drafts.length) return page;
      const hidden = new Set(
        await listDismissedCartIds(
          reader,
          page.drafts.map((d) => d.id),
        ),
      );
      return { ...page, drafts: page.drafts.filter((d) => !hidden.has(d.id)) };
    })
    .catch(() => null);
  const [page, prices, orders] = await Promise.all([
    drafts,
    readCheckoutPrices().catch((): Record<string, number | undefined> => ({})),
    drafts.then((result) => {
      const ids = result?.drafts.map(({ id }) => id) ?? [];
      return ids.length && canCreatePrivateDraft()
        ? listCartOrders(createServiceClient(), reader.ownerId, ids).catch(
            () => null,
          )
        : [];
    }),
  ]);
  const orderByDraft = new Map(
    orders?.map((order) => [order.invitation_id, order]),
  );
  const items =
    page?.drafts.flatMap((draft) => {
      const order = orderByDraft.get(draft.id);
      const amount = order?.amount_paise ?? prices[draft.templateKey];
      if (!isStorefrontTemplate(draft.templateKey) || amount === undefined)
        return [];
      const state = order ? orderDisplayStatus(order) : "Ready for checkout";
      if (["Paid", "Refunded or revoked", "On hold"].includes(state)) return [];
      const canCheckout =
        Boolean(order) || invitationSchema.safeParse(draft.data).success;
      return [
        {
          draft,
          amount,
          state: canCheckout ? state : "Details required",
          canCheckout,
        },
      ];
    }) ?? [];
  return (
    <AccountShell
      current="/cart"
      title="My cart"
      description="Review your saved invitations and check out individually."
    >
      {!page || !orders ? (
        <p role="alert">We couldn’t load your cart. Try again in a moment.</p>
      ) : items.length ? (
        <div className="ux-cart-layout">
          <div className="ux-list">
            {items.map(({ draft, amount, state, canCheckout }) => (
              <InvitationSummary
                key={draft.id}
                draft={draft}
                status={state}
                actions={
                  <>
                    <Link className="yv4-button" href={`/studio/${draft.id}`}>
                      Edit invitation
                    </Link>
                    {canCheckout && (
                      <Link
                        className="yv4-button yv4-button--solid"
                        href={`/checkout/${draft.id}`}
                      >
                        Continue to checkout
                      </Link>
                    )}
                    <CartButton id={draft.id} operation="remove" />
                  </>
                }
              >
                <p className="ux-money">{formatListingPrice(amount)}</p>
              </InvitationSummary>
            ))}
          </div>
          <aside className="ux-panel">
            <h2>Order summary</h2>
            <p>
              {items.length} {items.length === 1 ? "invitation" : "invitations"}{" "}
              on this page
            </p>
            {items.length === 1 && (
              <p className="ux-money">{formatListingPrice(items[0].amount)}</p>
            )}
            <p>
              Each invitation has its own checkout and payment confirmation.
            </p>
          </aside>
        </div>
      ) : (
        <section className="ux-panel">
          <h2>
            {cursor.success ? "No more invitations" : "Your cart is empty"}
          </h2>
          <p>
            Invitations eligible for checkout appear here. Removing one from
            your cart keeps the private draft.
          </p>
          <Link className="yv4-button" href="/studio">
            My invitations
          </Link>{" "}
          <Link className="yv4-button yv4-button--solid" href="/templates">
            Explore templates
          </Link>
        </section>
      )}
      {(cursor.success || page?.nextCursor) && (
        <nav className="ux-row-actions" aria-label="Cart pages">
          {cursor.success && <Link href="/cart">First page</Link>}
          {page?.nextCursor && (
            <Link href={`/cart?after=${page.nextCursor}`}>
              More invitations
            </Link>
          )}
        </nav>
      )}
    </AccountShell>
  );
}
