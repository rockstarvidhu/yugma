import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import { AccountShell } from "@/components/account/AccountShell";
import { formatListingPrice } from "@/components/storefront/v4-catalogue";
import {
  listOwnedOrders,
  orderDisplayStatus,
  requireAccountReader,
} from "@/lib/account/store";
import { getStorefrontCatalogue } from "@/lib/storefront-catalogue";

export const metadata: Metadata = {
  title: "Orders & payments",
  description:
    "Review invitation purchases, payment status and receipts in your YUGMA account.",
  robots: { index: false, follow: false },
};
const orderDate = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeZone: "Asia/Kolkata",
});

export default async function OrdersPage({
  searchParams,
}: PageProps<"/account/orders">) {
  const reader = await requireAccountReader("/account/orders");
  const query = (await searchParams).page;
  const page =
    typeof query === "string" && /^[1-9]\d{0,3}$/.test(query)
      ? Number(query)
      : 1;
  const results = await listOwnedOrders(reader, page).catch(() => null);
  const designs = getStorefrontCatalogue();
  const names = new Map(designs.map((item) => [item.templateId, item.name]));
  names.set("afterglow", "Afterglow");
  names.set("heirloom", "Heirloom");
  return (
    <AccountShell
      current="/account/orders"
      title="Orders & payments"
      description="Review payment status, amounts and references for your invitations."
    >
      {!results ? (
        <p role="alert">We couldn’t load your orders. Please try again.</p>
      ) : results.orders.length ? (
        <ul className="ux-list yc-orders">
          {results.orders.map((order) => {
            const status = orderDisplayStatus(order);
            const design = designs.find(
              (item) => item.templateId === order.templateKey,
            );
            const date = order.verified_at ?? order.created_at;
            return (
              <li
                className="ux-panel ux-order-row"
                key={order.id}
                data-status={status}
              >
                {design && (
                  <Image
                    src={design.preview.src}
                    alt=""
                    width={72}
                    height={94}
                  />
                )}
                <div className="yc-order-info">
                  <span className="ux-status-badge">
                    {status}
                    {order.payment_mode === "test" ? " · Test Mode" : ""}
                  </span>
                  <h2>
                    {names.get(order.templateKey ?? "") ?? "Wedding invitation"}
                  </h2>
                  <p>
                    <time dateTime={date}>
                      {orderDate.format(new Date(date))}
                    </time>
                    {order.gateway_order_id && (
                      <>
                        {" "}
                        ·{" "}
                        <span className="ux-order-reference">
                          {order.gateway_order_id}
                        </span>
                      </>
                    )}
                  </p>
                </div>
                <div>
                  {order.promo_original_paise && (
                    <small>
                      Original {formatListingPrice(order.promo_original_paise)}{" "}
                      · 50% off (−
                      {formatListingPrice(
                        order.promo_original_paise - order.amount_paise,
                      )}
                      )
                    </small>
                  )}
                  <p className="ux-money">
                    {formatListingPrice(order.amount_paise)}
                  </p>
                  {order.payment_mode === results.paymentMode && (
                    <Link
                      className="yv4-button"
                      href={`/checkout/${order.invitation_id}`}
                    >
                      View details
                    </Link>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <section className="ux-panel">
          <h2>No orders {page > 1 ? "on this page" : "yet"}</h2>
          <p>Order details appear after you start checkout.</p>
          <Link href="/studio" className="yv4-button">
            My invitations
          </Link>
        </section>
      )}
      {(page > 1 || results?.hasMore) && (
        <nav className="ux-row-actions" aria-label="Orders pages">
          {page > 1 && (
            <Link href={`/account/orders?page=${page - 1}`}>Previous</Link>
          )}
          {results?.hasMore && (
            <Link href={`/account/orders?page=${page + 1}`}>Next</Link>
          )}
        </nav>
      )}
    </AccountShell>
  );
}
